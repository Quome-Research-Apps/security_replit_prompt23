import { 
  users,
  conversations, 
  conversationMembers, 
  messages,
  type Conversation,
  type InsertConversation,
  type ConversationMember,
  type InsertConversationMember,
  type Message,
  type InsertMessage,
  type ConversationWithDetails,
  type MessageWithSender,
} from "@shared/schema";
import type { User } from "@shared/models/auth";
import { db } from "./db";
import { eq, and, desc, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  
  // Conversations
  getConversationsForUser(userId: string): Promise<ConversationWithDetails[]>;
  getConversation(id: string): Promise<ConversationWithDetails | undefined>;
  createConversation(conversation: InsertConversation, memberIds: string[]): Promise<Conversation>;
  findDirectConversation(userId1: string, userId2: string): Promise<Conversation | undefined>;
  
  // Conversation Members
  addConversationMember(member: InsertConversationMember): Promise<ConversationMember>;
  removeConversationMember(conversationId: string, userId: string): Promise<void>;
  updateMemberAdmin(conversationId: string, userId: string, isAdmin: boolean): Promise<void>;
  isConversationMember(conversationId: string, userId: string): Promise<boolean>;
  isConversationAdmin(conversationId: string, userId: string): Promise<boolean>;
  
  // Messages
  getMessages(conversationId: string, limit?: number): Promise<MessageWithSender[]>;
  createMessage(message: InsertMessage): Promise<Message>;
}

export class DatabaseStorage implements IStorage {
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getConversationsForUser(userId: string): Promise<ConversationWithDetails[]> {
    // Get conversation IDs the user is a member of
    const memberRows = await db
      .select({ conversationId: conversationMembers.conversationId })
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId));

    if (memberRows.length === 0) return [];

    const conversationIds = memberRows.map(r => r.conversationId);

    // Get conversations with members
    const convos = await db
      .select()
      .from(conversations)
      .where(inArray(conversations.id, conversationIds))
      .orderBy(desc(conversations.updatedAt));

    // Get all members for these conversations
    const allMembers = await db
      .select()
      .from(conversationMembers)
      .where(inArray(conversationMembers.conversationId, conversationIds));

    // Get user info for all members
    const memberUserIds = Array.from(new Set(allMembers.map(m => m.userId)));
    const memberUsers = memberUserIds.length > 0 
      ? await db.select().from(users).where(inArray(users.id, memberUserIds))
      : [];
    const userMap = new Map(memberUsers.map(u => [u.id, u]));

    // Get last message for each conversation
    const lastMessages = await Promise.all(
      conversationIds.map(async (convId) => {
        const [msg] = await db
          .select()
          .from(messages)
          .where(eq(messages.conversationId, convId))
          .orderBy(desc(messages.createdAt))
          .limit(1);
        return { conversationId: convId, message: msg };
      })
    );
    const lastMessageMap = new Map(
      lastMessages.filter(lm => lm.message).map(lm => [lm.conversationId, lm.message])
    );

    return convos.map(conv => ({
      ...conv,
      members: allMembers
        .filter(m => m.conversationId === conv.id)
        .map(m => ({
          ...m,
          user: userMap.get(m.userId)!,
        })),
      lastMessage: lastMessageMap.get(conv.id),
    }));
  }

  async getConversation(id: string): Promise<ConversationWithDetails | undefined> {
    const [conv] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id));

    if (!conv) return undefined;

    const members = await db
      .select()
      .from(conversationMembers)
      .where(eq(conversationMembers.conversationId, id));

    const memberUserIds = members.map(m => m.userId);
    const memberUsers = memberUserIds.length > 0
      ? await db.select().from(users).where(inArray(users.id, memberUserIds))
      : [];
    const userMap = new Map(memberUsers.map(u => [u.id, u]));

    return {
      ...conv,
      members: members.map(m => ({
        ...m,
        user: userMap.get(m.userId)!,
      })),
    };
  }

  async createConversation(conversation: InsertConversation, memberIds: string[]): Promise<Conversation> {
    const [conv] = await db.insert(conversations).values(conversation).returning();

    // Add all members (creator is always admin for groups)
    for (const userId of memberIds) {
      await db.insert(conversationMembers).values({
        conversationId: conv.id,
        userId,
        isAdmin: userId === conversation.createdById && conversation.isGroup,
      });
    }

    return conv;
  }

  async findDirectConversation(userId1: string, userId2: string): Promise<Conversation | undefined> {
    // Find a non-group conversation where both users are members
    const user1Convos = await db
      .select({ conversationId: conversationMembers.conversationId })
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId1));

    if (user1Convos.length === 0) return undefined;

    const conversationIds = user1Convos.map(r => r.conversationId);

    // Check which of these are direct (not group) and have userId2
    for (const convId of conversationIds) {
      const [conv] = await db
        .select()
        .from(conversations)
        .where(and(eq(conversations.id, convId), eq(conversations.isGroup, false)));

      if (conv) {
        const [member] = await db
          .select()
          .from(conversationMembers)
          .where(and(
            eq(conversationMembers.conversationId, convId),
            eq(conversationMembers.userId, userId2)
          ));
        if (member) return conv;
      }
    }

    return undefined;
  }

  async addConversationMember(member: InsertConversationMember): Promise<ConversationMember> {
    const [newMember] = await db.insert(conversationMembers).values(member).returning();
    return newMember;
  }

  async removeConversationMember(conversationId: string, userId: string): Promise<void> {
    await db
      .delete(conversationMembers)
      .where(and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId)
      ));
  }

  async updateMemberAdmin(conversationId: string, userId: string, isAdmin: boolean): Promise<void> {
    await db
      .update(conversationMembers)
      .set({ isAdmin })
      .where(and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId)
      ));
  }

  async isConversationMember(conversationId: string, userId: string): Promise<boolean> {
    const [member] = await db
      .select()
      .from(conversationMembers)
      .where(and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId)
      ));
    return !!member;
  }

  async isConversationAdmin(conversationId: string, userId: string): Promise<boolean> {
    const [member] = await db
      .select()
      .from(conversationMembers)
      .where(and(
        eq(conversationMembers.conversationId, conversationId),
        eq(conversationMembers.userId, userId),
        eq(conversationMembers.isAdmin, true)
      ));
    return !!member;
  }

  async getMessages(conversationId: string, limit: number = 100): Promise<MessageWithSender[]> {
    const msgs = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt))
      .limit(limit);

    // Reverse to get chronological order
    msgs.reverse();

    const senderIds = Array.from(new Set(msgs.map(m => m.senderId)));
    const senderUsers = senderIds.length > 0
      ? await db.select().from(users).where(inArray(users.id, senderIds))
      : [];
    const userMap = new Map(senderUsers.map(u => [u.id, u]));

    return msgs.map(msg => ({
      ...msg,
      sender: userMap.get(msg.senderId)!,
    }));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();

    // Update conversation's updatedAt
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, message.conversationId));

    return msg;
  }
}

export const storage = new DatabaseStorage();
