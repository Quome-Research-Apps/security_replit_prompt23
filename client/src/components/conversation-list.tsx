import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./user-avatar";
import { GroupAvatar } from "./group-avatar";
import type { ConversationWithDetails } from "@shared/schema";
import type { User } from "@shared/models/auth";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface ConversationListProps {
  conversations: ConversationWithDetails[];
  currentUserId: string;
  selectedId?: string;
  onSelect: (conversation: ConversationWithDetails) => void;
  onlineUsers: Set<string>;
}

export function ConversationList({ 
  conversations, 
  currentUserId, 
  selectedId, 
  onSelect,
  onlineUsers 
}: ConversationListProps) {
  return (
    <ScrollArea className="flex-1">
      <div className="space-y-1 p-2">
        {conversations.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <p className="text-sm">No conversations yet</p>
            <p className="text-xs mt-1">Start a new chat to begin messaging</p>
          </div>
        ) : (
          conversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              currentUserId={currentUserId}
              isSelected={selectedId === conversation.id}
              onSelect={onSelect}
              onlineUsers={onlineUsers}
            />
          ))
        )}
      </div>
    </ScrollArea>
  );
}

interface ConversationItemProps {
  conversation: ConversationWithDetails;
  currentUserId: string;
  isSelected: boolean;
  onSelect: (conversation: ConversationWithDetails) => void;
  onlineUsers: Set<string>;
}

function ConversationItem({ 
  conversation, 
  currentUserId, 
  isSelected, 
  onSelect,
  onlineUsers 
}: ConversationItemProps) {
  const otherMembers = conversation.members.filter(m => m.userId !== currentUserId);
  const displayUser = otherMembers[0]?.user;
  const isOnline = displayUser ? onlineUsers.has(displayUser.id) : false;

  const displayName = conversation.isGroup 
    ? conversation.name 
    : displayUser 
      ? `${displayUser.firstName || ""} ${displayUser.lastName || ""}`.trim() || displayUser.email
      : "Unknown";

  const lastMessagePreview = conversation.lastMessage?.content;
  const lastMessageTime = conversation.lastMessage?.createdAt;

  return (
    <button
      onClick={() => onSelect(conversation)}
      className={cn(
        "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors hover-elevate",
        isSelected 
          ? "bg-sidebar-accent" 
          : "hover:bg-sidebar-accent/50"
      )}
      data-testid={`conversation-item-${conversation.id}`}
    >
      {conversation.isGroup ? (
        <GroupAvatar name={conversation.name} size="md" />
      ) : displayUser ? (
        <UserAvatar user={displayUser} showOnlineStatus isOnline={isOnline} size="md" />
      ) : (
        <div className="h-10 w-10 rounded-full bg-muted" />
      )}
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium truncate">{displayName}</span>
          {lastMessageTime && (
            <span className="text-xs text-muted-foreground flex-shrink-0">
              {formatDistanceToNow(new Date(lastMessageTime), { addSuffix: false })}
            </span>
          )}
        </div>
        {lastMessagePreview && (
          <p className="text-sm text-muted-foreground truncate mt-0.5">
            {lastMessagePreview}
          </p>
        )}
      </div>

      {conversation.unreadCount && conversation.unreadCount > 0 && (
        <Badge variant="default" className="h-5 min-w-5 px-1.5 text-xs">
          {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
        </Badge>
      )}
    </button>
  );
}
