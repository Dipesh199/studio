
'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getAllUsers } from '@/lib/users';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { User, Group, Expense } from '@/lib/types';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getGroupsForUser } from '@/lib/groups';
import { getExpensesForUser } from '@/lib/expenses';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import SaveExpenseDialog from '@/components/save-expense-dialog';
import { DeleteExpenseDialog } from '@/components/delete-expense-dialog';
import type { Timestamp } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';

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

function StatusBadge({ status }: { status: Expense['status'] }) {
    switch (status) {
        case 'pending':
            return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Pending</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Rejected</Badge>;
        case 'accepted':
            return <Badge variant="outline" className="border-green-500 text-green-600">Accepted</Badge>;
        default:
            return null;
    }
}

export default function HistoryPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [isSaveExpenseOpen, setSaveExpenseOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [isDeleteExpenseOpen, setDeleteExpenseOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const groupsQuery = useMemo(() => (user ? getGroupsForUser(user.uid) : null), [user]);
  const expensesQuery = useMemo(() => (user ? getExpensesForUser(user.uid) : null), [user]);
  
  const { data: groups, loading: groupsLoading } = useFirestoreQuery(groupsQuery);
  const { data: expenses, loading: expensesLoading } = useFirestoreQuery(expensesQuery);

  useEffect(() => {
    const fetchUsers = async () => {
      const userList = await getAllUsers();
      setUsers(userList);
    };
    fetchUsers();
  }, []);

  const handleEditExpense = (expense: Expense) => {
    setExpenseToEdit(expense);
    setSaveExpenseOpen(true);
  };
  
  const handleDeleteExpense = (expense: Expense) => {
    setExpenseToDelete(expense);
    setDeleteExpenseOpen(true);
  };

  if (expensesLoading || groupsLoading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <PageHeader title="Expense History">
          <SidebarTrigger className="hidden md:flex" />
        </PageHeader>
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const sortedExpenses = [...expenses].sort((a, b) => {
    const dateA = a.date instanceof Date ? a.date.getTime() : (typeof a.date === 'string' ? new Date(a.date).getTime() : a.date.toMillis());
    const dateB = b.date instanceof Date ? b.date.getTime() : (typeof b.date === 'string' ? new Date(b.date).getTime() : b.date.toMillis());
    return dateB - dateA;
  });

  const getGroupName = (expense: Expense) => {
    if (expense.groupId === 'personal') {
      const otherMemberId = expense.participants.find(p => p !== expense.paidById);
      const otherMember = users.find(u => u.id === otherMemberId);
      return otherMember ? `Personal with ${otherMember.name}` : 'Personal';
    }
    const group = groups.find((g) => g.id === expense.groupId);
    return group?.name || 'Group';
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <PageHeader title="Expense History" >
        <SidebarTrigger className="hidden md:flex" />
      </PageHeader>
      
      <SaveExpenseDialog
        open={isSaveExpenseOpen}
        onOpenChange={setSaveExpenseOpen}
        groups={groups}
        users={users}
        currentUserId={user!.uid}
        expenseToEdit={expenseToEdit}
      />
      {expenseToDelete && (
        <DeleteExpenseDialog
          expense={expenseToDelete}
          open={isDeleteExpenseOpen}
          onOpenChange={setDeleteExpenseOpen}
        />
      )}

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>Paid By</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                 <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedExpenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    No expenses yet. Add one from the dashboard!
                  </TableCell>
                </TableRow>
              ) : sortedExpenses.map((expense) => {
                const payer = users.find((u) => u.id === expense.paidById);
                const canEdit = expense.status === 'pending' && expense.paidById === user?.uid;
                const canDelete = expense.paidById === user?.uid;

                return (
                  <TableRow key={expense.id}>
                    <TableCell>{formatDate(expense.date)}</TableCell>
                    <TableCell className="font-medium">{expense.description}</TableCell>
                    <TableCell>{getGroupName(expense)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {payer && (
                          <Image
                            src={payer.avatarUrl}
                            alt={payer.name}
                            width={24}
                            height={24}
                            className="rounded-full"
                             data-ai-hint="person avatar"
                          />
                        )}
                        <span>{payer?.id === user?.uid ? 'You' : payer?.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrency(expense.amount)}
                    </TableCell>
                     <TableCell>
                        <StatusBadge status={expense.status} />
                     </TableCell>
                     <TableCell>
                        {(canEdit || canDelete) && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button className="flex items-center justify-center h-8 w-8 p-0 rounded-md hover:bg-muted">
                                        <span className="sr-only">Open menu</span>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    {canEdit && (
                                        <DropdownMenuItem onClick={() => handleEditExpense(expense)}>
                                            <Pencil className="mr-2 h-4 w-4" />
                                            <span>Edit</span>
                                        </DropdownMenuItem>
                                    )}
                                    {canDelete && (
                                        <DropdownMenuItem onClick={() => handleDeleteExpense(expense)} className="text-red-600">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            <span>Delete</span>
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
