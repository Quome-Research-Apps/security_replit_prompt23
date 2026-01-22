import { UserAvatar } from "./user-avatar";
import { GroupAvatar } from "./group-avatar";
import { OnlineIndicator } from "./online-indicator";
import { Button } from "@/components/ui/button";
import { Users, Settings, MoreVertical } from "lucide-react";
import type { ConversationWithDetails } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatHeaderProps {
  conversation: ConversationWithDetails;
  currentUserId: string;
  onlineUsers: Set<string>;
  onManageMembers: () => void;
}

export function ChatHeader({ 
  conversation, 
  currentUserId, 
  onlineUsers,
  onManageMembers 
}: ChatHeaderProps) {
  const otherMembers = conversation.members.filter(m => m.userId !== currentUserId);
  const displayUser = otherMembers[0]?.user;
  const isOnline = displayUser ? onlineUsers.has(displayUser.id) : false;

  const displayName = conversation.isGroup 
    ? conversation.name 
    : displayUser 
      ? `${displayUser.firstName || ""} ${displayUser.lastName || ""}`.trim() || displayUser.email
      : "Unknown";

  const onlineCount = conversation.isGroup 
    ? conversation.members.filter(m => onlineUsers.has(m.userId)).length
    : null;

  return (
    <div className="h-16 border-b flex items-center justify-between px-4 bg-background">
      <div className="flex items-center gap-3">
        {conversation.isGroup ? (
          <GroupAvatar name={conversation.name} size="md" />
        ) : displayUser ? (
          <UserAvatar user={displayUser} showOnlineStatus isOnline={isOnline} size="md" />
        ) : (
          <div className="h-10 w-10 rounded-full bg-muted" />
        )}
        
        <div>
          <h2 className="font-semibold" data-testid="text-conversation-name">{displayName}</h2>
          <p className="text-xs text-muted-foreground">
            {conversation.isGroup ? (
              <>
                {conversation.members.length} members
                {onlineCount !== null && onlineCount > 0 && (
                  <span className="ml-1">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-online mx-1" />
                    {onlineCount} online
                  </span>
                )}
              </>
            ) : isOnline ? (
              <span className="flex items-center gap-1">
                <OnlineIndicator isOnline size="sm" />
                Online
              </span>
            ) : (
              "Offline"
            )}
          </p>
        </div>
      </div>

      {conversation.isGroup && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" data-testid="button-conversation-menu">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onManageMembers}>
              <Users className="h-4 w-4 mr-2" />
              Manage Members
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
