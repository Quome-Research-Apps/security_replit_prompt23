import { cn } from "@/lib/utils";

interface OnlineIndicatorProps {
  isOnline: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function OnlineIndicator({ isOnline, className, size = "md" }: OnlineIndicatorProps) {
  const sizeClasses = {
    sm: "h-2 w-2",
    md: "h-2.5 w-2.5",
    lg: "h-3 w-3",
  };

  return (
    <span
      className={cn(
        "rounded-full ring-2 ring-background",
        sizeClasses[size],
        isOnline ? "bg-status-online" : "bg-status-offline",
        className
      )}
      data-testid={`indicator-online-${isOnline ? "active" : "inactive"}`}
    />
  );
}
