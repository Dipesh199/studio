
'use client'

import Image from 'next/image';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { calculateBalances } from '@/lib/balance';
import type { User, Group, Expense, Notification } from '@/lib/types';
import { Scale } from 'lucide-react';
import SettleUpDialog from '@/components/settle-up-dialog';
import { useAuth } from '@/contexts/auth-context';
import SaveExpenseDialog from '@/components/save-expense-dialog';
import { useState, useEffect, useMemo } from 'react';
import { getAllUsers } from '@/lib/users';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getGroupsForUser } from '@/lib/groups';
import { getExpensesForUser } from '@/lib/expenses';
import { Skeleton } from '@/components/ui/skeleton';
import type { Timestamp } from 'firebase/firestore';
import { getNotificationsForUser } from '@/lib/notifications';
import { ActivityFeed } from '@/components/activity-feed';


function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [isSaveExpenseOpen, setSaveExpenseOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  const currentUserId = user!.uid;
  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId]);
  
  const groupsQuery = useMemo(() => getGroupsForUser(currentUserId), [currentUserId]);
  const expensesQuery = useMemo(() => getExpensesForUser(currentUserId), [currentUserId]);
  const notificationsQuery = useMemo(() => getNotificationsForUser(currentUserId), [currentUserId]);

  const { data: groups, loading: groupsLoading } = useFirestoreQuery<Group>(groupsQuery);
  const { data: expenses, loading: expensesLoading } = useFirestoreQuery<Expense>(expensesQuery);
  const { data: notifications, loading: notificationsLoading } = useFirestoreQuery<Notification>(notificationsQuery);
  
  useEffect(() => {
    async function loadUsers() {
      const allUsers = await getAllUsers();
      setUsers(allUsers);
    }
    loadUsers();
  }, []);
  
  const handleAddExpense = () => {
    setSaveExpenseOpen(true);
  };
  
  if (groupsLoading || expensesLoading || notificationsLoading || !users.length || !currentUser) {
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


  return (
    <>
      <PageHeader title="Dashboard">
         <Button onClick={handleAddExpense}>Add Expense</Button>
      </PageHeader>
      
      <SaveExpenseDialog
        open={isSaveExpenseOpen}
        onOpenChange={setSaveExpenseOpen}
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
            <ActivityFeed notifications={notifications.slice(0,5)} users={users} groups={groups} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
