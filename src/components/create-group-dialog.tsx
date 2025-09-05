
'use client';

import { useState } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import type { User, Group } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useAuth } from '@/contexts/auth-context';

const createGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required.'),
  members: z.array(z.string()).min(1, 'You must select at least one member.'),
});

type CreateGroupFormValues = z.infer<typeof createGroupSchema>;

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  users: User[];
  onGroupCreated: (newGroup: Group) => void;
}

export default function CreateGroupDialog({
  open,
  onOpenChange,
  users,
  onGroupCreated,
}: CreateGroupDialogProps) {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();

  const otherUsers = users.filter(u => u.id !== currentUser?.uid);

  const form = useForm<CreateGroupFormValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: '',
      members: [],
    },
  });

  const onSubmit = (data: CreateGroupFormValues) => {
    if (!currentUser) {
        toast({ title: "Error", description: "You must be logged in to create a group.", variant: "destructive" });
        return;
    }
    
    const newGroup: Group = {
      id: `group-${Date.now()}`,
      name: data.name,
      members: [...data.members, currentUser.uid],
    };
    
    onGroupCreated(newGroup);
    
    toast({
      title: 'Group Created!',
      description: `The group "${data.name}" has been successfully created.`,
    });
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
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
            
            <FormField
              control={form.control}
              name="members"
              render={() => (
                <FormItem>
                    <FormLabel>Select Members</FormLabel>
                    <p className="text-sm text-muted-foreground">You are automatically included in the group.</p>
                    <ScrollArea className="h-40 rounded-md border">
                        <div className="p-4">
                            {otherUsers.map((user) => (
                                <FormField
                                key={user.id}
                                control={form.control}
                                name="members"
                                render={({ field }) => {
                                    return (
                                    <FormItem
                                        key={user.id}
                                        className="flex flex-row items-start space-x-3 space-y-0"
                                    >
                                        <FormControl>
                                        <Checkbox
                                            checked={field.value?.includes(user.id)}
                                            onCheckedChange={(checked) => {
                                            return checked
                                                ? field.onChange([...(field.value || []), user.id])
                                                : field.onChange(
                                                    field.value?.filter(
                                                    (value) => value !== user.id
                                                    )
                                                )
                                            }}
                                        />
                                        </FormControl>
                                        <FormLabel className="font-normal">
                                        {user.name}
                                        </FormLabel>
                                    </FormItem>
                                    )
                                }}
                                />
                            ))}
                        </div>
                    </ScrollArea>
                    <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              </DialogClose>
              <Button type="submit">Create Group</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
