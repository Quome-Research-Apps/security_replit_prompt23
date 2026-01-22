import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserAvatar } from "./user-avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2, Search, Users } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@shared/models/auth";

interface CreateConversationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string;
  onSuccess: (conversationId: string) => void;
}

export function CreateConversationDialog({ 
  open, 
  onOpenChange, 
  currentUserId,
  onSuccess 
}: CreateConversationDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [isGroup, setIsGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const { toast } = useToast();

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: open,
  });

  const filteredUsers = users.filter(user => {
    if (user.id === currentUserId) return false;
    const name = `${user.firstName || ""} ${user.lastName || ""} ${user.email || ""}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/conversations", {
        isGroup,
        name: isGroup ? groupName : null,
        memberIds: selectedUsers,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      onSuccess(data.id);
      handleClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create conversation",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setSearch("");
    setSelectedUsers([]);
    setIsGroup(false);
    setGroupName("");
    onOpenChange(false);
  };

  const toggleUser = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const canCreate = selectedUsers.length > 0 && (!isGroup || groupName.trim());

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Conversation</DialogTitle>
          <DialogDescription>
            Start a new chat or create a group
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox 
              id="is-group" 
              checked={isGroup} 
              onCheckedChange={(checked) => setIsGroup(checked === true)}
              data-testid="checkbox-is-group"
            />
            <Label htmlFor="is-group" className="flex items-center gap-2 cursor-pointer">
              <Users className="h-4 w-4" />
              Create a group chat
            </Label>
          </div>

          {isGroup && (
            <Input
              placeholder="Group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              data-testid="input-group-name"
            />
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-users"
            />
          </div>

          <ScrollArea className="h-[200px] border rounded-lg">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                No users found
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {filteredUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => toggleUser(user.id)}
                    className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors hover-elevate ${
                      selectedUsers.includes(user.id) ? "bg-primary/10" : ""
                    }`}
                    data-testid={`user-option-${user.id}`}
                  >
                    <Checkbox checked={selectedUsers.includes(user.id)} />
                    <UserAvatar user={user} size="sm" />
                    <div className="text-left flex-1 min-w-0">
                      <p className="font-medium truncate text-sm">
                        {user.firstName || user.lastName 
                          ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
                          : user.email}
                      </p>
                      {(user.firstName || user.lastName) && user.email && (
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>

          {selectedUsers.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {selectedUsers.length} user{selectedUsers.length !== 1 ? "s" : ""} selected
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleClose} data-testid="button-cancel">
              Cancel
            </Button>
            <Button 
              onClick={() => createMutation.mutate()} 
              disabled={!canCreate || createMutation.isPending}
              data-testid="button-create-conversation"
            >
              {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {isGroup ? "Create Group" : "Start Chat"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
