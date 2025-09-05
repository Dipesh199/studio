
'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { deleteExpense } from '@/lib/expenses';
import type { Expense, User, Group } from '@/lib/types';
import { useAuth } from '@/contexts/auth-context';

interface DeleteExpenseDialogProps {
  expense: Expense;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  users: User[];
  groups: Group[];
}

export function DeleteExpenseDialog({
  expense,
  open,
  onOpenChange,
  users,
  groups
}: DeleteExpenseDialogProps) {
  const { user: currentUser } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!currentUser) return;
    setIsDeleting(true);
    const user = users.find(u => u.id === currentUser.id);
    if (!user) {
        setIsDeleting(false);
        return;
    };

    try {
      await deleteExpense(expense, user, users, groups);
      toast({
        title: 'Expense Deleted',
        description: `"${expense.description}" has been successfully deleted.`,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to delete expense:', error);
      toast({
        variant: 'destructive',
        title: 'Deletion Failed',
        description: 'An error occurred while deleting the expense.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the expense
            for "{expense.description}".
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
