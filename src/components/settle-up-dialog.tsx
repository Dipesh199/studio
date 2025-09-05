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
import type { User } from '@/lib/types';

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
  const { toast } = useToast();

  const handleSettle = () => {
    // In a real app, this would trigger an API call to record the settlement
    toast({
      title: 'Balance Settled!',
      description: `You've recorded a settlement of ${formatCurrency(amount)} with ${otherUser.name}.`,
    });
    setOpen(false);
  };

  const fromUser = type === 'youOwe' ? currentUser : otherUser;
  const toUser = type === 'youOwe' ? otherUser : currentUser;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Settle up</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settle Balance</DialogTitle>
          <DialogDescription>
            Record a payment between you and {otherUser.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="my-4 rounded-lg border p-4 text-center">
            <p className="text-sm text-muted-foreground">{fromUser.name} paid {toUser.name}</p>
            <p className="text-3xl font-bold">{formatCurrency(amount)}</p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSettle}>Confirm Payment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
