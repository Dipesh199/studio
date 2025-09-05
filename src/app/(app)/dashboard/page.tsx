
'use client'

import Image from 'next/image';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { calculateBalances } from '@/lib/balance';
import type { User, Group, Expense } from '@/lib/types';
import { CircleDollarSign, Scale, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import SettleUpDialog from '@/components/settle-up-dialog';
import { useAuth } from '@/contexts/auth-context';
import SaveExpenseDialog from '@/components/save-expense-dialog';
import { useState, useEffect, useMemo } from 'react';
import { getAllUsers } from '@/lib/users';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getGroupsForUser } from '@/lib/groups';
import { getExpensesForUser } from '@/lib/expenses';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { DeleteExpenseDialog } from '@/components/delete-expense-dialog';
import type { Timestamp } from 'firebase/firestore';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function formatDate(date: string | Date | Timestamp): string {
    if (typeof date === 'string') {
        return new Date(date).toLocaleDateString();
    }
    if (date instanceof Date) {
        return date.toLocaleDateString();
    }
    // It's a Firestore Timestamp
    return date.toDate().toLocaleDateString();
}


export default function DashboardPage() {
  const { user } = useAuth();
  const [isSaveExpenseOpen, setSaveExpenseOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [isDeleteExpenseOpen, setDeleteExpenseOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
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
  
  const handleEditExpense = (expense: Expense) => {
    setExpenseToEdit(expense);
    setSaveExpenseOpen(true);
  };
  
  const handleDeleteExpense = (expense: Expense) => {
    setExpenseToDelete(expense);
    setDeleteExpenseOpen(true);
  };
  
  const handleAddExpense = () => {
    setExpenseToEdit(null);
    setSaveExpenseOpen(true);
  };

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

  const recentExpenses = [...expenses].sort((a, b) => {
    const dateA = a.date instanceof Date ? a.date.getTime() : (typeof a.date === 'string' ? new Date(a.date).getTime() : a.date.toMillis());
    const dateB = b.date instanceof Date ? b.date.getTime() : (typeof b.date === 'string' ? new Date(b.date).getTime() : b.date.toMillis());
    return dateB - dateA;
  }).slice(0, 5);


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
        expenseToEdit={expenseToEdit}
      />
      {expenseToDelete && (
        <DeleteExpenseDialog
          expense={expenseToDelete}
          open={isDeleteExpenseOpen}
          onOpenChange={setDeleteExpenseOpen}
        />
      )}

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
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Description</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Your Share</TableHead>
                             <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {recentExpenses.map((expense) => {
                            const isPersonal = expense.groupId === 'personal';
                            const group = isPersonal ? null : groups.find((g) => g.id === expense.groupId);
                            const youPaid = expense.paidById === currentUserId;
                            const share = expense.amount / expense.participants.length;
                            const yourShareAmount = youPaid ? expense.amount - share : (expense.participants.includes(currentUserId) ? -share : 0);

                            if (Math.abs(yourShareAmount) < 0.01 && !expense.description.startsWith('Payment')) return null;
                            
                            return (
                            <TableRow key={expense.id}>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <p className="font-medium">{expense.description}</p>
                                        {group ? (
                                            <Badge variant="outline">{group.name}</Badge>
                                        ) : (
                                            <Badge variant="secondary">Personal</Badge>
                                        )}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {youPaid ? 'You paid' : `${users.find(u => u.id === expense.paidById)?.name || 'Someone'} paid`} {formatCurrency(expense.amount)}
                                    </p>
                                </TableCell>
                                <TableCell>{formatDate(expense.date)}</TableCell>
                                <TableCell className="text-right">
                                    <span className={`font-medium ${yourShareAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {yourShareAmount >= 0 ? '+' : '-'} {formatCurrency(Math.abs(yourShareAmount))}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-8 w-8 p-0" disabled>
                                                <span className="sr-only">Open menu</span>
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => handleEditExpense(expense)}>
                                                <Pencil className="mr-2 h-4 w-4" />
                                                <span>Edit</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleDeleteExpense(expense)} className="text-red-600">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                <span>Delete</span>
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
