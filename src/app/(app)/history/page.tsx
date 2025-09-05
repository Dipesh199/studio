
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

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default function HistoryPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);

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

  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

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
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedExpenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No expenses yet. Add one from the dashboard!
                  </TableCell>
                </TableRow>
              ) : sortedExpenses.map((expense) => {
                const payer = users.find((u) => u.id === expense.paidById);
                return (
                  <TableRow key={expense.id}>
                    <TableCell>{new Date(expense.date).toLocaleDateString()}</TableCell>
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
