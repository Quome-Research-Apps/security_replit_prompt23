import { useEffect, useRef } from "react";
import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./user-avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { MessageWithSender } from "@shared/schema";
import { Loader2 } from "lucide-react";

interface MessageThreadProps {
  messages: MessageWithSender[];
  currentUserId: string;
  isLoading?: boolean;
}

export function MessageThread({ messages, currentUserId, isLoading }: MessageThreadProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <p className="text-lg font-medium">No messages yet</p>
          <p className="text-sm mt-1">Send a message to start the conversation</p>
        </div>
      </div>
    );
  }

  // Group messages by date
  const groupedMessages = groupMessagesByDate(messages);

  return (
    <ScrollArea className="flex-1 p-4" ref={scrollRef}>
      <div className="space-y-6 max-w-3xl mx-auto">
        {Object.entries(groupedMessages).map(([date, msgs]) => (
          <div key={date}>
            <div className="flex items-center justify-center mb-4">
              <span className="text-xs text-muted-foreground bg-background px-3 py-1 rounded-full">
                {date}
              </span>
            </div>
            <div className="space-y-3">
              {msgs.map((message, idx) => {
                const isOwn = message.senderId === currentUserId;
                const showAvatar = !isOwn && (idx === 0 || msgs[idx - 1].senderId !== message.senderId);
                const isLastInGroup = idx === msgs.length - 1 || msgs[idx + 1].senderId !== message.senderId;
                
                return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    isOwn={isOwn}
                    showAvatar={showAvatar}
                    isLastInGroup={isLastInGroup}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}

interface MessageBubbleProps {
  message: MessageWithSender;
  isOwn: boolean;
  showAvatar: boolean;
  isLastInGroup: boolean;
}

function MessageBubble({ message, isOwn, showAvatar, isLastInGroup }: MessageBubbleProps) {
  const time = format(new Date(message.createdAt), "h:mm a");

  return (
    <div
      className={cn("flex gap-2", isOwn ? "justify-end" : "justify-start")}
      data-testid={`message-${message.id}`}
    >
      {!isOwn && (
        <div className={cn("w-8 flex-shrink-0", !showAvatar && "invisible")}>
          {showAvatar && (
            <UserAvatar user={message.sender} size="sm" />
          )}
        </div>
      )}
      
      <div className={cn("max-w-[70%] group", isOwn ? "items-end" : "items-start")}>
        {showAvatar && !isOwn && (
          <span className="text-xs text-muted-foreground mb-1 block">
            {message.sender.firstName || message.sender.email}
          </span>
        )}
        <div
          className={cn(
            "px-4 py-2.5 rounded-2xl break-words",
            isOwn 
              ? "bg-primary text-primary-foreground rounded-br-md" 
              : "bg-muted rounded-bl-md"
          )}
        >
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
        {isLastInGroup && (
          <span 
            className={cn(
              "text-[10px] text-muted-foreground mt-1 opacity-0 group-hover:opacity-100 transition-opacity",
              isOwn ? "text-right block" : "text-left block"
            )}
          >
            {time}
          </span>
        )}
      </div>
    </div>
  );
}

function groupMessagesByDate(messages: MessageWithSender[]): Record<string, MessageWithSender[]> {
  return messages.reduce((groups, message) => {
    const date = new Date(message.createdAt);
    let dateKey: string;
    
    if (isToday(date)) {
      dateKey = "Today";
    } else if (isYesterday(date)) {
      dateKey = "Yesterday";
    } else {
      dateKey = format(date, "MMMM d, yyyy");
    }
    
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(message);
    return groups;
  }, {} as Record<string, MessageWithSender[]>);
}
