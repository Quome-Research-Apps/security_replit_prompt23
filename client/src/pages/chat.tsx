import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useWebSocket, type WebSocketMessage } from "@/lib/websocket";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { ConversationList } from "@/components/conversation-list";
import { MessageThread } from "@/components/message-thread";
import { MessageInput } from "@/components/message-input";
import { ChatHeader } from "@/components/chat-header";
import { CreateConversationDialog } from "@/components/create-conversation-dialog";
import { ManageMembersDialog } from "@/components/manage-members-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  MessageCircle, 
  Plus, 
  LogOut, 
  Loader2, 
  MessageSquarePlus,
  Users 
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ConversationWithDetails, MessageWithSender } from "@shared/schema";

export default function ChatPage() {
  const { user, logout, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  // WebSocket handler
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case "message":
        // Invalidate messages for the conversation
        queryClient.invalidateQueries({ 
          queryKey: ["/api/conversations", message.payload.conversationId, "messages"] 
        });
        queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
        break;
      case "online_status":
        setOnlineUsers(new Set(message.payload.onlineUsers || []));
        break;
      case "conversation_update":
      case "member_added":
      case "member_removed":
        queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
        break;
    }
  }, []);

  const { send, isConnected } = useWebSocket(handleWebSocketMessage);

  // Fetch conversations
  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<ConversationWithDetails[]>({
    queryKey: ["/api/conversations"],
    refetchInterval: 30000,
  });

  // Get selected conversation
  const selectedConversation = conversations.find(c => c.id === selectedConversationId);

  // Fetch messages for selected conversation
  const { data: messages = [], isLoading: messagesLoading } = useQuery<MessageWithSender[]>({
    queryKey: ["/api/conversations", selectedConversationId, "messages"],
    enabled: !!selectedConversationId,
    refetchInterval: selectedConversationId ? 5000 : false,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!selectedConversationId) throw new Error("No conversation selected");
      const res = await apiRequest("POST", `/api/conversations/${selectedConversationId}/messages`, {
        content,
      });
      return res.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/conversations", selectedConversationId, "messages"] 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      
      // Send via WebSocket for real-time
      send({
        type: "message",
        payload: {
          conversationId: selectedConversationId,
          message: newMessage,
        },
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="h-screen flex bg-background">
      {/* Sidebar */}
      <div className="w-80 border-r flex flex-col bg-sidebar">
        {/* Sidebar Header */}
        <div className="h-16 border-b flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <MessageCircle className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">ChatFlow</span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowCreateDialog(true)}
              data-testid="button-new-conversation"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Conversations List */}
        {conversationsLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ConversationList
            conversations={conversations}
            currentUserId={user.id}
            selectedId={selectedConversationId ?? undefined}
            onSelect={(c) => setSelectedConversationId(c.id)}
            onlineUsers={onlineUsers}
          />
        )}

        {/* User Profile */}
        <div className="p-3 border-t">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-full flex items-center gap-3 p-2 rounded-lg hover-elevate transition-colors">
                <UserAvatar user={user} showOnlineStatus isOnline size="sm" />
                <div className="flex-1 text-left min-w-0">
                  <p className="font-medium text-sm truncate">
                    {user.firstName || user.lastName 
                      ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
                      : user.email}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem onClick={() => logout()} data-testid="button-logout">
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            <ChatHeader
              conversation={selectedConversation}
              currentUserId={user.id}
              onlineUsers={onlineUsers}
              onManageMembers={() => setShowMembersDialog(true)}
            />
            <MessageThread
              messages={messages}
              currentUserId={user.id}
              isLoading={messagesLoading}
            />
            <MessageInput
              onSend={(content) => sendMessageMutation.mutate(content)}
              isSending={sendMessageMutation.isPending}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
              <MessageSquarePlus className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Welcome to ChatFlow</h2>
            <p className="text-muted-foreground max-w-md mb-6">
              Select a conversation from the sidebar or start a new chat to begin messaging
            </p>
            <Button onClick={() => setShowCreateDialog(true)} data-testid="button-start-chat">
              <Plus className="h-4 w-4 mr-2" />
              Start a New Chat
            </Button>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <CreateConversationDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        currentUserId={user.id}
        onSuccess={(conversationId) => setSelectedConversationId(conversationId)}
      />

      {selectedConversation && (
        <ManageMembersDialog
          open={showMembersDialog}
          onOpenChange={setShowMembersDialog}
          conversation={selectedConversation}
          currentUserId={user.id}
        />
      )}
    </div>
  );
}
