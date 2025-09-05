
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import AddExpenseDialog from '@/components/add-expense-dialog';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getAllUsers } from '@/lib/users';
import { getExpensesForGroup } from '@/lib/expenses';
import type { Group, User, Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

function formatCurrency(amount: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
}

export default function GroupDetailPage() {
    const { user } = useAuth();
    const params = useParams();
    const groupId = params.groupId as string;

    const [group, setGroup] = useState<Group | null>(null);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [groupMembers, setGroupMembers] = useState<User[]>([]);
    const [loadingGroup, setLoadingGroup] = useState(true);
    const [isAddExpenseOpen, setAddExpenseOpen] = useState(false);

    const expensesQuery = useMemo(() => getExpensesForGroup(groupId), [groupId]);
    const { data: expenses, loading: expensesLoading } = useFirestoreQuery(expensesQuery);
    
    useEffect(() => {
        async function fetchGroupAndUsers() {
            if (!groupId) return;
            setLoadingGroup(true);

            // Fetch all users
            const usersList = await getAllUsers();
            setAllUsers(usersList);

            // Fetch group details
            const groupDocRef = doc(db, 'groups', groupId);
            const groupDocSnap = await getDoc(groupDocRef);

            if (groupDocSnap.exists()) {
                const groupData = { id: groupDocSnap.id, ...groupDocSnap.data() } as Group;
                setGroup(groupData);
                const members = usersList.filter(u => groupData.members.includes(u.id));
                setGroupMembers(members);
            } else {
                console.error("No such group!");
            }
            setLoadingGroup(false);
        }

        fetchGroupAndUsers();
    }, [groupId]);

    const sortedExpenses = useMemo(() => {
        return [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [expenses]);

    if (loadingGroup || !user) {
        return (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
                 <PageHeader title={<Skeleton className="h-8 w-48" />} >
                     <Skeleton className="h-10 w-32" />
                 </PageHeader>
                <div className="grid gap-6">
                    <Card>
                        <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
                        <CardContent><Skeleton className="h-10 w-full" /></CardContent>
                    </Card>
                    <Card>
                        <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
                        <CardContent className="pt-6">
                            <div className="space-y-4">
                                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }
    
    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <PageHeader title={group?.name || 'Group'}>
                <Button onClick={() => setAddExpenseOpen(true)}>Add Expense</Button>
            </PageHeader>

            {group && (
                <AddExpenseDialog
                    open={isAddExpenseOpen}
                    onOpenChange={setAddExpenseOpen}
                    groups={[group]}
                    users={allUsers}
                    currentUserId={user.uid}
                />
            )}

            <div className="grid gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Members</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-4">
                        {groupMembers.map(member => (
                            <div key={member.id} className="flex flex-col items-center gap-2">
                                <Avatar>
                                    <AvatarImage src={member.avatarUrl} alt={member.name} data-ai-hint="person avatar" />
                                    <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-medium">{member.name}</span>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Group Expense History</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Paid By</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {expensesLoading ? (
                                     [...Array(3)].map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell><Skeleton className="h-4 w-24"/></TableCell>
                                            <TableCell><Skeleton className="h-4 w-32"/></TableCell>
                                            <TableCell><Skeleton className="h-4 w-20"/></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto"/></TableCell>
                                        </TableRow>
                                     ))
                                ) : sortedExpenses.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            No expenses yet. Add one to get started!
                                        </TableCell>
                                    </TableRow>
                                ) : sortedExpenses.map((expense) => {
                                    const payer = allUsers.find((u) => u.id === expense.paidById);
                                    return (
                                        <TableRow key={expense.id}>
                                            <TableCell>{new Date(expense.date).toLocaleDateString()}</TableCell>
                                            <TableCell className="font-medium">{expense.description}</TableCell>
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
        </div>
    );
}

