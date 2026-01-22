import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { OnlineIndicator } from "./online-indicator";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  user: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    profileImageUrl?: string | null;
    email?: string | null;
  };
  showOnlineStatus?: boolean;
  isOnline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function UserAvatar({ 
  user, 
  showOnlineStatus = false, 
  isOnline = false,
  size = "md",
  className 
}: UserAvatarProps) {
  const initials = [user.firstName?.[0], user.lastName?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || user.email?.[0]?.toUpperCase() || "?";

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const indicatorPositions = {
    sm: "-bottom-0.5 -right-0.5",
    md: "bottom-0 right-0",
    lg: "bottom-0.5 right-0.5",
  };

  return (
    <div className={cn("relative", className)}>
      <Avatar className={cn(sizeClasses[size])}>
        <AvatarImage src={user.profileImageUrl || undefined} alt={`${user.firstName || "User"}`} />
        <AvatarFallback className="bg-primary/10 text-primary font-medium text-sm">
          {initials}
        </AvatarFallback>
      </Avatar>
      {showOnlineStatus && (
        <OnlineIndicator 
          isOnline={isOnline} 
          className={cn("absolute", indicatorPositions[size])}
          size={size === "lg" ? "md" : "sm"}
        />
      )}
    </div>
  );
}
