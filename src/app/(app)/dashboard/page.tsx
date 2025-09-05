
'use client'

import Image from 'next/image';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { calculateBalances } from '@/lib/balance';
import type { User, Group, Expense } from '@/lib/types';
import { CircleDollarSign, Scale } from 'lucide-react';
import SettleUpDialog from '@/components/settle-up-dialog';
import { useAuth } from '@/contexts/auth-context';
import AddExpenseDialog from '@/components/add-expense-dialog';
import { useState, useEffect, useMemo } from 'react';
import { getAllUsers } from '@/lib/users';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getGroupsForUser } from '@/lib/groups';
import { getExpensesForUser } from '@/lib/expenses';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [isAddExpenseOpen, setAddExpenseOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  const currentUserId = user!.uid;
  const currentUser = { id: user!.uid, name: user!.displayName || 'Anonymous', avatarUrl: user!.photoURL || '', email: user!.email || '' } as User;
  
  const groupsQuery = useMemo(() => getGroupsForUser(currentUserId), [currentUserId]);
  const expensesQuery = useMemo(() => getExpensesForUser(currentUserId), [currentUserId]);

  const { data: groups, loading: groupsLoading } = useFirestoreQuery(groupsQuery);
  const { data: expenses, loading: expensesLoading } = useFirestoreQuery(expensesQuery);
  
  useEffect(() => {
    async function loadUsers() {
      const allUsers = await getAllUsers();
      setUsers(allUsers);
    }
    loadUsers();
  }, []);
  
  if (groupsLoading || expensesLoading || !users.length) {
    return (
      <>
        <PageHeader title="Dashboard">
          <Button disabled>Add Expense</Button>
        </PageHeader>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-32 mb-2" />
              <Skeleton className="h-3 w-48" />
            </CardContent>
          </Card>
           <Card className="lg:col-span-2">
            <CardHeader>
               <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-full mb-4" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
           <Card className="md:col-span-2 lg:col-span-3">
            <CardHeader>
               <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-12 w-full mb-4" />
               <Skeleton className="h-12 w-full mb-4" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const allBalances = calculateBalances(currentUserId, expenses, users, groups);
  
  const totalOwedToYou = allBalances.reduce((acc, b) => (b.type === 'owesYou' ? acc + b.amount : acc), 0);
  const totalYouOwe = allBalances.reduce((acc, b) => (b.type === 'youOwe' ? acc + b.amount : acc), 0);
  const netBalance = totalOwedToYou - totalYouOwe;

  const recentExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard">
         <Button onClick={() => setAddExpenseOpen(true)}>Add Expense</Button>
      </PageHeader>
      
      <AddExpenseDialog
        open={isAddExpenseOpen}
        onOpenChange={setAddExpenseOpen}
        groups={groups}
        users={users}
        currentUserId={currentUserId}
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Balance</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {netBalance >= 0 ? '+' : '-'} {formatCurrency(Math.abs(netBalance))}
            </div>
            <p className="text-xs text-muted-foreground">
              {netBalance >= 0 ? 'You are owed this amount in total' : 'You owe this amount in total'}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle>Balance Summary</CardTitle>
            </CardHeader>
            <CardContent>
                {allBalances.length === 0 ? (
                    <p className="text-sm text-muted-foreground">You are all settled up!</p>
                ) : (
                    <ul className="space-y-4">
                        {allBalances.map(balance => {
                            const otherUser = users.find(u => u.id === balance.userId);
                            if (!otherUser) return null;
                            if (!currentUser) return null;
                            return (
                                <li key={balance.userId} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Image src={otherUser.avatarUrl} alt={otherUser.name} width={40} height={40} className="rounded-full" data-ai-hint="person avatar" />
                                        <div>
                                            <p className="font-medium">{otherUser.name}</p>
                                            <p className={`text-sm ${balance.type === 'owesYou' ? 'text-green-600' : 'text-red-600'}`}>
                                                {balance.type === 'owesYou' ? `owes you ${formatCurrency(balance.amount)}` : `you owe ${formatCurrency(balance.amount)}`}
                                            </p>
                                        </div>
                                    </div>
                                    <SettleUpDialog 
                                        currentUser={currentUser}
                                        otherUser={otherUser}
                                        amount={balance.amount}
                                        type={balance.type}
                                    />
                                </li>
                            )
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>

        <Card className="md:col-span-2 lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentExpenses.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent expenses to show.</p>
            ) : (
                <ul className="space-y-4">
                {recentExpenses.map((expense) => {
                    const payer = users.find((u) => u.id === expense.paidById);
                    const isPersonal = expense.groupId === 'personal';
                    const group = isPersonal ? null : groups.find((g) => g.id === expense.groupId);
                    const youPaid = expense.paidById === currentUserId;
                    
                    let descriptionText = '';
                    if (youPaid) {
                        descriptionText = 'You paid for';
                    } else {
                        descriptionText = `${payer?.name || 'Someone'} paid for`;
                    }
                    
                    let share = expense.amount / expense.participants.length;
                    
                    let subheadingText = '';
                    if (isPersonal) {
                        const otherMemberId = expense.participants.find(p => p !== currentUserId);
                        const otherMember = users.find(u => u.id === otherMemberId);
                        if(youPaid) {
                            subheadingText = `You lent ${otherMember?.name || 'someone'} ${formatCurrency(share)}`;
                        } else {
                            subheadingText = `${payer?.name || 'Someone'} lent you ${formatCurrency(share)}`;
                        }
                    } else { // Group expense
                        if(youPaid) {
                            subheadingText = `You lent the group ${formatCurrency(expense.amount - share)}`;
                        } else {
                            subheadingText = `You borrowed ${formatCurrency(share)}`;
                        }
                    }


                    return (
                    <li key={expense.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                            <CircleDollarSign className="h-5 w-5 text-secondary-foreground" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="font-medium">{expense.description}</p>
                                {group ? (
                                    <Badge variant="outline">{group.name}</Badge>
                                ) : (
                                    <Badge variant="secondary">Personal</Badge>
                                )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {subheadingText}
                            </p>
                        </div>
                        </div>
                        <div className="text-right">
                            <p className={`font-medium ${youPaid ? 'text-green-600' : 'text-red-600'}`}>
                                {youPaid ? '+' : '-'} {formatCurrency(youPaid ? expense.amount - share : share)}
                            </p>
                            <p className="text-sm text-muted-foreground">{new Date(expense.date).toLocaleDateString()}</p>
                        </div>
                    </li>
                    );
                })}
                </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
