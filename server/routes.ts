import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated, getSession } from "./replit_integrations/auth";
import { insertMessageSchema } from "@shared/schema";
import { z } from "zod";
import type { IncomingMessage } from "http";
import session from "express-session";

// Track online users and their WebSocket connections
const onlineUsers = new Map<string, Set<WebSocket>>();
const wsToUser = new Map<WebSocket, string>();

function broadcastOnlineStatus() {
  const onlineUserIds = Array.from(onlineUsers.keys());
  const message = JSON.stringify({
    type: "online_status",
    payload: { onlineUsers: onlineUserIds },
  });

  // Broadcast to all connected clients
  onlineUsers.forEach((connections) => {
    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  });
}

// Broadcast only to users who are members of the conversation
async function broadcastToConversationMembers(conversationId: string, message: any, excludeUserId?: string) {
  const msgStr = JSON.stringify(message);
  
  // Get conversation members
  const conversation = await storage.getConversation(conversationId);
  if (!conversation) return;
  
  const memberIds = new Set(conversation.members.map(m => m.userId));
  
  memberIds.forEach((userId) => {
    if (userId !== excludeUserId && onlineUsers.has(userId)) {
      const connections = onlineUsers.get(userId);
      connections?.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(msgStr);
        }
      });
    }
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Get all users (for creating conversations)
  app.get("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Get user's conversations
  app.get("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getConversationsForUser(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Create a new conversation
  app.post("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { isGroup, name, memberIds } = req.body;

      if (!memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
        return res.status(400).json({ message: "At least one member is required" });
      }

      // For direct messages, check if conversation already exists
      if (!isGroup && memberIds.length === 1) {
        const existingConv = await storage.findDirectConversation(userId, memberIds[0]);
        if (existingConv) {
          return res.json(existingConv);
        }
      }

      // Create new conversation
      const allMemberIds = [userId, ...memberIds.filter((id: string) => id !== userId)];
      const conversation = await storage.createConversation(
        {
          isGroup: isGroup || false,
          name: isGroup ? name : null,
          createdById: userId,
        },
        allMemberIds
      );

      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  // Get messages for a conversation
  app.get("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;

      // Check if user is a member
      const isMember = await storage.isConversationMember(conversationId, userId);
      if (!isMember) {
        return res.status(403).json({ message: "Not a member of this conversation" });
      }

      const messages = await storage.getMessages(conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Send a message
  app.post("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;

      // Check if user is a member
      const isMember = await storage.isConversationMember(conversationId, userId);
      if (!isMember) {
        return res.status(403).json({ message: "Not a member of this conversation" });
      }

      const { content } = req.body;
      if (!content || typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ message: "Message content is required" });
      }

      const message = await storage.createMessage({
        conversationId,
        senderId: userId,
        content: content.trim(),
      });

      // Broadcast only to conversation members
      await broadcastToConversationMembers(conversationId, {
        type: "message",
        payload: { conversationId, message },
      }, userId);

      res.status(201).json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Add member to conversation (admin only for groups)
  app.post("/api/conversations/:id/members", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      const { userId: newUserId } = req.body;

      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (!conversation.isGroup) {
        return res.status(400).json({ message: "Cannot add members to direct messages" });
      }

      // Check if requester is admin
      const isAdmin = await storage.isConversationAdmin(conversationId, userId);
      if (!isAdmin) {
        return res.status(403).json({ message: "Only admins can add members" });
      }

      // Check if user is already a member
      const alreadyMember = await storage.isConversationMember(conversationId, newUserId);
      if (alreadyMember) {
        return res.status(400).json({ message: "User is already a member" });
      }

      const member = await storage.addConversationMember({
        conversationId,
        userId: newUserId,
        isAdmin: false,
      });

      await broadcastToConversationMembers(conversationId, {
        type: "member_added",
        payload: { conversationId, userId: newUserId },
      });

      res.status(201).json(member);
    } catch (error) {
      console.error("Error adding member:", error);
      res.status(500).json({ message: "Failed to add member" });
    }
  });

  // Remove member from conversation (admin only)
  app.delete("/api/conversations/:id/members/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      const targetUserId = req.params.userId;

      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (!conversation.isGroup) {
        return res.status(400).json({ message: "Cannot remove members from direct messages" });
      }

      // Check if requester is admin (or removing themselves)
      const isAdmin = await storage.isConversationAdmin(conversationId, userId);
      if (!isAdmin && userId !== targetUserId) {
        return res.status(403).json({ message: "Only admins can remove other members" });
      }

      await storage.removeConversationMember(conversationId, targetUserId);

      await broadcastToConversationMembers(conversationId, {
        type: "member_removed",
        payload: { conversationId, userId: targetUserId },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error removing member:", error);
      res.status(500).json({ message: "Failed to remove member" });
    }
  });

  // Update member admin status
  app.patch("/api/conversations/:id/members/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      const targetUserId = req.params.userId;
      const { isAdmin: newAdminStatus } = req.body;

      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (!conversation.isGroup) {
        return res.status(400).json({ message: "Cannot modify admin status in direct messages" });
      }

      // Check if requester is admin
      const isAdmin = await storage.isConversationAdmin(conversationId, userId);
      if (!isAdmin) {
        return res.status(403).json({ message: "Only admins can modify admin status" });
      }

      await storage.updateMemberAdmin(conversationId, targetUserId, newAdminStatus);

      await broadcastToConversationMembers(conversationId, {
        type: "conversation_update",
        payload: { conversationId },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating member:", error);
      res.status(500).json({ message: "Failed to update member" });
    }
  });

  // Setup WebSocket server with session-based authentication
  const sessionMiddleware = getSession();
  
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", async (ws, req) => {
    let userId: string | null = null;

    // Parse session from request using the session middleware
    const mockRes = {
      setHeader: () => {},
      getHeader: () => undefined,
      end: () => {},
    };
    
    await new Promise<void>((resolve) => {
      sessionMiddleware(req as any, mockRes as any, () => resolve());
    });

    // Get user from session
    const sessionReq = req as any;
    if (sessionReq.session?.passport?.user?.claims?.sub) {
      userId = sessionReq.session.passport.user.claims.sub;
      wsToUser.set(ws, userId);

      if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
      }
      onlineUsers.get(userId)!.add(ws);

      // Broadcast updated online status
      broadcastOnlineStatus();
    }

    ws.on("message", async (data) => {
      if (!userId) {
        // Not authenticated
        return;
      }
      
      try {
        const message = JSON.parse(data.toString());

        // Handle message broadcasts (message is already saved via API)
        if (message.type === "message" && message.payload?.conversationId) {
          // Verify user is a member of the conversation
          const isMember = await storage.isConversationMember(message.payload.conversationId, userId);
          if (isMember) {
            await broadcastToConversationMembers(
              message.payload.conversationId,
              message,
              userId
            );
          }
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });

    ws.on("close", () => {
      const closedUserId = wsToUser.get(ws);
      if (closedUserId) {
        const userConnections = onlineUsers.get(closedUserId);
        if (userConnections) {
          userConnections.delete(ws);
          if (userConnections.size === 0) {
            onlineUsers.delete(closedUserId);
          }
        }
        wsToUser.delete(ws);
        broadcastOnlineStatus();
      }
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });

  return httpServer;
}
