
'use client';

import { useState, useMemo, useEffect } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import type { User, Group, Expense } from '@/lib/types';
import { getExpenseSuggestion } from '@/lib/actions';
import { Wand2 } from 'lucide-react';
import { Separator } from './ui/separator';
import { createExpense, updateExpense } from '@/lib/expenses';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const expenseSchema = z.object({
  description: z.string().min(1, 'Description is required.'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0.'),
  groupId: z.string(), // Can be 'personal'
  paidById: z.string().min(1, 'Please select who paid.'),
  personalExpenseUserId: z.string().optional(), // For personal expenses
}).refine(data => {
    if (data.groupId === 'personal' && !data.personalExpenseUserId) {
        return false;
    }
    return true;
}, {
    message: "Please select a person for the personal expense.",
    path: ["personalExpenseUserId"],
});


type ExpenseFormValues = z.infer<typeof expenseSchema>;

interface SaveExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: Group[];
  users: User[];
  currentUserId: string;
  expenseToEdit?: Expense | null;
  defaultPersonalUserId?: string;
}

export default function SaveExpenseDialog({
  open,
  onOpenChange,
  groups,
  users,
  currentUserId,
  expenseToEdit,
  defaultPersonalUserId,
}: SaveExpenseDialogProps) {
  const { toast } = useToast();
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentUserData, setCurrentUserData] = useState<User | null>(null);

  const isEditMode = !!expenseToEdit;

  useEffect(() => {
    if (currentUserId) {
        const userDocRef = doc(db, 'users', currentUserId);
        const unsubscribe = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                setCurrentUserData({ id: doc.id, ...doc.data() } as User);
            }
        });
        return () => unsubscribe();
    }
  }, [currentUserId]);

  // If only one group is passed, it's the context for the expense.
  const isGroupContext = groups.length === 1 && groups[0].id !== 'personal';
  const isPersonContext = !!defaultPersonalUserId;
  
  const getDefaultGroupId = () => {
    if (isGroupContext) return groups[0].id;
    if (isPersonContext) return 'personal';
    return '';
  }


  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
  });
  
  useEffect(() => {
    if (open) {
      if (isEditMode) {
        const personalUser = expenseToEdit.groupId === 'personal' 
            ? expenseToEdit.participants.find(p => p !== expenseToEdit.paidById)
            : undefined;

        form.reset({
          description: expenseToEdit.description,
          amount: expenseToEdit.amount,
          groupId: expenseToEdit.groupId,
          paidById: expenseToEdit.paidById,
          personalExpenseUserId: personalUser,
        });
      } else {
        form.reset({
          description: '',
          amount: 0,
          groupId: getDefaultGroupId(),
          paidById: currentUserId,
          personalExpenseUserId: defaultPersonalUserId || '',
        });
      }
    }
  }, [open, isEditMode, expenseToEdit, isGroupContext, isPersonContext, defaultPersonalUserId, currentUserId, form, groups]);


  const selectedGroupId = form.watch('groupId');

  const availablePayers = useMemo(() => {
    if (selectedGroupId === 'personal') {
      const personalExpenseUserId = form.watch('personalExpenseUserId');
      if (!personalExpenseUserId) return users.filter(u => u.id === currentUserId);
      const selectedUser = users.find(u => u.id === personalExpenseUserId);
      const currentUser = users.find(u => u.id === currentUserId);
      const payerList = [currentUser, selectedUser].filter(Boolean) as User[];
      // Remove duplicates
      return payerList.filter((user, index, self) =>
        index === self.findIndex((u) => (
          u.id === user.id
        ))
      );
    }
    const group = groups.find(g => g.id === selectedGroupId);
    if (!group) return users.filter(u => u.id === currentUserId); // Default to just current user if no group selected
    return users.filter(u => group.members.includes(u.id));
  }, [selectedGroupId, groups, users, currentUserId, form.watch('personalExpenseUserId')]);
  
  const otherUsersInNetwork = useMemo(() => {
      if (!currentUserData || !currentUserData.contacts) return [];
      return users.filter(u => currentUserData.contacts!.includes(u.id) && u.id !== currentUserId);
  }, [currentUserData, users, currentUserId]);


  const handleSuggestion = async () => {
    const description = form.getValues('description');
    if (!description) {
      toast({
        variant: 'destructive',
        title: 'Uh oh!',
        description: 'Please enter a description first to get a suggestion.',
      });
      return;
    }
    setIsSuggesting(true);
    try {
      const suggestion = await getExpenseSuggestion({ description });
      if (suggestion) {
        form.setValue('amount', suggestion.amount, { shouldValidate: true });
        toast({
          title: 'Suggestion applied!',
          description: `We've set the amount to $${suggestion.amount}.`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Suggestion failed',
          description: 'Could not generate a suggestion for this expense.',
        });
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Suggestion failed',
        description: 'An error occurred while getting a suggestion.',
      });
    } finally {
      setIsSuggesting(false);
    }
  };

  const onSubmit = async (data: ExpenseFormValues) => {
    setIsSubmitting(true);

    let participants: string[] = [];
    let status: 'pending' | 'accepted' = 'accepted';

    if (data.groupId === 'personal') {
      // Ensure personalExpenseUserId is valid
      if (!data.personalExpenseUserId || !users.find(u => u.id === data.personalExpenseUserId)) {
        toast({ variant: "destructive", title: "Invalid User", description: "Please select a valid user for the personal expense." });
        setIsSubmitting(false);
        return;
      }
      participants = [data.paidById, data.personalExpenseUserId];
      // Personal expenses between two people require approval if someone else paid or if it's split.
      if(data.paidById === currentUserId) {
        status = 'pending';
      }

    } else {
      const group = groups.find(g => g.id === data.groupId);
      if (group) {
        participants = group.members;
      }
      status = 'accepted'; // Group expenses are auto-approved
    }
    
    // Settlements are a form of personal expense that should be auto-accepted.
    if (data.description.toLowerCase().startsWith('payment from')) {
        status = 'accepted';
    }


    const expensePayload: Partial<Expense> = {
      description: data.description,
      amount: data.amount,
      groupId: data.groupId,
      paidById: data.paidById,
      participants: Array.from(new Set(participants)), // Ensure unique participants
    };
    
    try {
        if (isEditMode) {
            await updateExpense(expenseToEdit.id, expensePayload);
            toast({
                title: 'Expense Updated!',
                description: `${data.description} has been successfully updated.`,
            });
        } else {
            const newExpense: Omit<Expense, 'id'> = {
                ...expensePayload,
                status: status,
                date: new Date().toISOString(),
            } as Omit<Expense, 'id'>;

            const currentUser = users.find(u => u.id === currentUserId);
            if (!currentUser) throw new Error("Current user not found");

            await createExpense(newExpense, currentUser);
            
            toast({
                title: status === 'pending' ? 'Expense Submitted for Approval' : 'Expense Added!',
                description: status === 'pending' 
                    ? `${data.description} has been sent to the other party for approval.`
                    : `${data.description} for $${data.amount} has been recorded.`,
            });
        }
        onOpenChange(false); // Close dialog on success
    } catch (error) {
      console.error('Failed to save expense', error);
      toast({
        variant: 'destructive',
        title: `Failed to ${isEditMode ? 'update' : 'add'} expense`,
        description: 'An error occurred while saving the expense.',
      });
    } finally {
        setIsSubmitting(false);
    }
  };

  const getDialogDescription = () => {
    if (isEditMode) return "Update the details of your expense."
    if (isGroupContext) return `Adding expense to "${groups.find(g => g.id === form.getValues('groupId'))?.name}"`
    if (isPersonContext) {
      const personName = users.find(u => u.id === defaultPersonalUserId)?.name;
      return `Adding personal expense with "${personName}"`
    }
    return "Select a group or a person for a personal expense."
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Expense' : 'Add Expense'}</DialogTitle>
          <DialogDescription>
             {getDialogDescription()}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input placeholder="e.g., Coffee, Movie tickets" {...field} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground"
                          onClick={handleSuggestion}
                          disabled={isSuggesting || isEditMode}
                          aria-label="Get AI suggestion"
                        >
                          <Wand2 className={`h-4 w-4 ${isSuggesting ? 'animate-pulse' : ''}`} />
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="space-y-2">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="0.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {!isGroupContext && !isPersonContext && (
                <div className="space-y-2">
                    <FormField
                    control={form.control}
                    name="groupId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Share with</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} disabled={isEditMode}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a group or person" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            <SelectItem value="personal">Personal Expense</SelectItem>
                            <Separator />
                            {groups.map((group) => (
                                <SelectItem key={group.id} value={group.id}>
                                {group.name}
                                </SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
            )}


            {selectedGroupId === 'personal' && !isPersonContext && (
               <div className="space-y-2">
                <FormField
                  control={form.control}
                  name="personalExpenseUserId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Person</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={isEditMode}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a person from your network" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {otherUsersInNetwork.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                       {otherUsersInNetwork.length === 0 && (
                            <p className="text-xs text-muted-foreground pt-1">
                                You haven&apos;t added anyone to your personal network yet. Go to People -&gt; Add People.
                            </p>
                        )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
            
            <div className="space-y-2">
              <FormField
                control={form.control}
                name="paidById"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Paid By</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select who paid" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availablePayers.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.id === currentUserId ? 'You' : user.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <DialogFooter>
               <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Expense'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
