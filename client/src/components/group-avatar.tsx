import { cn } from "@/lib/utils";
import { Users } from "lucide-react";

interface GroupAvatarProps {
  name?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function GroupAvatar({ name, size = "md", className }: GroupAvatarProps) {
  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <div 
      className={cn(
        "flex items-center justify-center rounded-full bg-primary/10",
        sizeClasses[size],
        className
      )}
    >
      <Users className={cn("text-primary", iconSizes[size])} />
    </div>
  );
}
