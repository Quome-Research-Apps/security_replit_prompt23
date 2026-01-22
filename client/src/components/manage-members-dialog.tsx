import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserAvatar } from "./user-avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, Crown, UserPlus, UserMinus, Shield } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@shared/models/auth";
import type { ConversationWithDetails } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ManageMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: ConversationWithDetails;
  currentUserId: string;
}

export function ManageMembersDialog({ 
  open, 
  onOpenChange, 
  conversation,
  currentUserId 
}: ManageMembersDialogProps) {
  const [search, setSearch] = useState("");
  const [showAddUser, setShowAddUser] = useState(false);
  const { toast } = useToast();

  const currentMember = conversation.members.find(m => m.userId === currentUserId);
  const isAdmin = currentMember?.isAdmin;

  const { data: allUsers = [], isLoading: isLoadingUsers } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: open && showAddUser,
  });

  const memberIds = new Set(conversation.members.map(m => m.userId));
  const availableUsers = allUsers.filter(u => !memberIds.has(u.id));
  const filteredAvailable = availableUsers.filter(user => {
    const name = `${user.firstName || ""} ${user.lastName || ""} ${user.email || ""}`.toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const addMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("POST", `/api/conversations/${conversation.id}/members`, { userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", conversation.id] });
      toast({ title: "Member added", description: "User has been added to the group" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/conversations/${conversation.id}/members/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", conversation.id] });
      toast({ title: "Member removed", description: "User has been removed from the group" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const toggleAdminMutation = useMutation({
    mutationFn: async ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
      await apiRequest("PATCH", `/api/conversations/${conversation.id}/members/${userId}`, { isAdmin });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", conversation.id] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Group Members</DialogTitle>
          <DialogDescription>
            {conversation.members.length} member{conversation.members.length !== 1 ? "s" : ""} in {conversation.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isAdmin && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setShowAddUser(!showAddUser)}
              data-testid="button-toggle-add-member"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              {showAddUser ? "Show Members" : "Add Member"}
            </Button>
          )}

          {showAddUser ? (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users to add..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-add-member"
                />
              </div>

              <ScrollArea className="h-[250px] border rounded-lg">
                {isLoadingUsers ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredAvailable.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                    No users available to add
                  </div>
                ) : (
                  <div className="p-2 space-y-1">
                    {filteredAvailable.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <UserAvatar user={user} size="sm" />
                          <div className="text-left">
                            <p className="font-medium text-sm">
                              {user.firstName || user.lastName 
                                ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
                                : user.email}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => addMemberMutation.mutate(user.id)}
                          disabled={addMemberMutation.isPending}
                          data-testid={`button-add-member-${user.id}`}
                        >
                          {addMemberMutation.isPending ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            "Add"
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </>
          ) : (
            <ScrollArea className="h-[300px] border rounded-lg">
              <div className="p-2 space-y-1">
                {conversation.members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-2 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar user={member.user} size="sm" />
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">
                            {member.user.firstName || member.user.lastName 
                              ? `${member.user.firstName || ""} ${member.user.lastName || ""}`.trim()
                              : member.user.email}
                          </p>
                          {member.isAdmin && (
                            <Badge variant="secondary" className="text-xs h-5 gap-1">
                              <Crown className="h-3 w-3" />
                              Admin
                            </Badge>
                          )}
                          {member.userId === currentUserId && (
                            <Badge variant="outline" className="text-xs h-5">You</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {isAdmin && member.userId !== currentUserId && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-member-actions-${member.userId}`}>
                            <Shield className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => toggleAdminMutation.mutate({ 
                              userId: member.userId, 
                              isAdmin: !member.isAdmin 
                            })}
                          >
                            <Crown className="h-4 w-4 mr-2" />
                            {member.isAdmin ? "Remove Admin" : "Make Admin"}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => removeMemberMutation.mutate(member.userId)}
                          >
                            <UserMinus className="h-4 w-4 mr-2" />
                            Remove from group
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
