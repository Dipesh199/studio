
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type { User, Group } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useAuth } from '@/contexts/auth-context';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { getAllUsers } from '@/lib/users';
import { createGroup } from '@/lib/groups';
import { X } from 'lucide-react';

const createGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required.'),
  members: z.array(z.string()).min(1, 'You must select at least one member.'),
});

type CreateGroupFormValues = z.infer<typeof createGroupSchema>;

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateGroupDialog({
  open,
  onOpenChange,
}: CreateGroupDialogProps) {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      const users = await getAllUsers();
      setAllUsers(users);
    }
    if (open) {
      fetchUsers();
    }
  }, [open]);

  const otherUsers = allUsers.filter(u => u.id !== currentUser?.uid);

  const form = useForm<CreateGroupFormValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: '',
      members: [],
    },
  });

  const selectedMemberIds = form.watch('members');
  const selectedMembers = otherUsers.filter(u => selectedMemberIds.includes(u.id));

  const availableUsers = otherUsers
    .filter(u => !selectedMemberIds.includes(u.id))
    .filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase()) || (u.email && u.email.toLowerCase().includes(searchQuery.toLowerCase())));

  const handleAddMember = (userId: string) => {
    const currentMembers = form.getValues('members');
    if (!currentMembers.includes(userId)) {
      form.setValue('members', [...currentMembers, userId], { shouldValidate: true });
    }
  };

  const handleRemoveMember = (userId: string) => {
    const currentMembers = form.getValues('members');
    form.setValue('members', currentMembers.filter(id => id !== userId), { shouldValidate: true });
  }

  const onSubmit = async (data: CreateGroupFormValues) => {
    if (!currentUser) {
        toast({ title: "Error", description: "You must be logged in to create a group.", variant: "destructive" });
        return;
    }
    setIsSubmitting(true);
    
    try {
        await createGroup({
            name: data.name,
            members: [...data.members, currentUser.uid],
        });
        
        toast({
          title: 'Group Created!',
          description: `The group "${data.name}" has been successfully created.`,
        });

        form.reset({ name: '', members: [] });
        setSearchQuery('');
        onOpenChange(false);
    } catch (error) {
        console.error('Failed to create group:', error);
        toast({
            title: 'Error creating group',
            description: 'There was a problem saving your group. Please try again.',
            variant: 'destructive',
        })
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) {
            form.reset({ name: '', members: [] });
            setSearchQuery('');
        }
        onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create a New Group</DialogTitle>
          <DialogDescription>
            Give your group a name and add members to start sharing expenses.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Vacation, Roommates" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className='space-y-2'>
              <FormLabel>Add Members</FormLabel>
               <p className="text-sm text-muted-foreground">You are automatically included in the group.</p>
              <Input 
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <ScrollArea className="h-40 rounded-md border">
                <div className="p-2">
                    {availableUsers.length > 0 ? availableUsers.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-2 hover:bg-muted rounded-md">
                           <div className="flex items-center gap-2">
                             <Avatar className="h-8 w-8">
                               <AvatarImage src={user.avatarUrl} alt={user.name} />
                               <AvatarFallback>{user.name ? user.name[0] : 'U'}</AvatarFallback>
                             </Avatar>
                             <div>
                                <p className="font-medium text-sm">{user.name}</p>
                                <p className="text-xs text-muted-foreground">{user.email}</p>
                             </div>
                           </div>
                           <Button type="button" size="sm" variant="outline" onClick={() => handleAddMember(user.id)}>Add</Button>
                        </div>
                    )) : (
                        <p className="p-4 text-center text-sm text-muted-foreground">No users found.</p>
                    )}
                </div>
            </ScrollArea>
            
            {selectedMembers.length > 0 && (
                <div>
                    <h4 className="text-sm font-medium mb-2">Selected Members</h4>
                    <div className="flex flex-wrap gap-2">
                        {selectedMembers.map(member => (
                            <Badge key={member.id} variant="secondary" className="flex items-center gap-1.5 pr-1">
                                {member.name}
                                <button type="button" onClick={() => handleRemoveMember(member.id)} className="rounded-full hover:bg-muted-foreground/20 p-0.5">
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                </div>
            )}
             <FormField
              control={form.control}
              name="members"
              render={() => (
                <FormItem>
                    <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Group"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
