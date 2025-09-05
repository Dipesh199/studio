
'use client';

import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import type { User, Expense } from '@/lib/types';
import { createExpense } from '@/lib/expenses';

interface SettleUpDialogProps {
  currentUser: User;
  otherUser: User;
  amount: number;
  type: 'youOwe' | 'owesYou';
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default function SettleUpDialog({ currentUser, otherUser, amount, type }: SettleUpDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSettle = async () => {
    setIsSubmitting(true);
    
    // The person who owes money is the one making the "payment"
    const payer = type === 'youOwe' ? currentUser : otherUser;
    const payee = type === 'youOwe' ? otherUser : currentUser;

    const payment: Omit<Expense, 'id'> = {
      description: `Payment from ${payer.name} to ${payee.name}`,
      amount: amount,
      paidById: payer.id,
      groupId: 'personal', // Settlements are always personal
      participants: [payer.id, payee.id],
      date: new Date().toISOString(),
      status: 'accepted', // Settlements are auto-accepted
    };

    try {
      await createExpense(payment, currentUser);
      toast({
        title: 'Balance Settled!',
        description: `You've recorded a settlement of ${formatCurrency(amount)} with ${otherUser.name}.`,
      });
      setOpen(false);
    } catch (error) {
       console.error('Failed to settle up:', error);
       toast({
        variant: 'destructive',
        title: 'Failed to settle up',
        description: 'An error occurred while recording the payment.',
      });
    } finally {
        setIsSubmitting(false);
    }
  };

  const fromUser = type === 'youOwe' ? currentUser : otherUser;
  const toUser = type === 'youOwe' ? otherUser : currentUser;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Settle up</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settle Balance</DialogTitle>
          <DialogDescription>
            Record a payment to settle the balance with {otherUser.name}. This will create a new payment transaction.
          </DialogDescription>
        </DialogHeader>
        <div className="my-4 rounded-lg border p-4 text-center">
            <p className="text-sm text-muted-foreground">{fromUser.name} is paying {toUser.name}</p>
            <p className="text-3xl font-bold">{formatCurrency(amount)}</p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" disabled={isSubmitting}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleSettle} disabled={isSubmitting}>
            {isSubmitting ? 'Recording...' : 'Confirm Payment'}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
