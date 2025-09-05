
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
import SaveExpenseDialog from '@/components/save-expense-dialog';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getAllUsers } from '@/lib/users';
import { getExpensesForGroup } from '@/lib/expenses';
import type { Group, User, Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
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

export default function GroupDetailPage() {
    const { user } = useAuth();
    const params = useParams();
    const groupId = params.groupId as string;

    const [group, setGroup] = useState<Group | null>(null);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [groupMembers, setGroupMembers] = useState<User[]>([]);
    const [loadingGroup, setLoadingGroup] = useState(true);
    const [isSaveExpenseOpen, setSaveExpenseOpen] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [isDeleteExpenseOpen, setDeleteExpenseOpen] = useState(false);
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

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
        return [...expenses].sort((a, b) => {
            const dateA = a.date instanceof Date ? a.date.getTime() : (typeof a.date === 'string' ? new Date(a.date).getTime() : a.date.toMillis());
            const dateB = b.date instanceof Date ? b.date.getTime() : (typeof b.date === 'string' ? new Date(b.date).getTime() : b.date.toMillis());
            return dateB - dateA;
        });
    }, [expenses]);
    
    const handleAddExpense = () => {
        setExpenseToEdit(null);
        setSaveExpenseOpen(true);
    };

    const handleEditExpense = (expense: Expense) => {
        setExpenseToEdit(expense);
        setSaveExpenseOpen(true);
    };

    const handleDeleteExpense = (expense: Expense) => {
        setExpenseToDelete(expense);
        setDeleteExpenseOpen(true);
    };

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
                <Button onClick={handleAddExpense}>Add Expense</Button>
            </PageHeader>

            {group && user && (
                <SaveExpenseDialog
                    open={isSaveExpenseOpen}
                    onOpenChange={setSaveExpenseOpen}
                    groups={[group]}
                    users={allUsers}
                    currentUserId={user.uid}
                    expenseToEdit={expenseToEdit}
                />
            )}
            {expenseToDelete && (
                <DeleteExpenseDialog
                    expense={expenseToDelete}
                    open={isDeleteExpenseOpen}
                    onOpenChange={setDeleteExpenseOpen}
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
                                    <TableHead className="w-[50px]"></TableHead>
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
                                            <TableCell><Skeleton className="h-8 w-8"/></TableCell>
                                        </TableRow>
                                     ))
                                ) : sortedExpenses.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No expenses yet. Add one to get started!
                                        </TableCell>
                                    </TableRow>
                                ) : sortedExpenses.map((expense) => {
                                    const payer = allUsers.find((u) => u.id === expense.paidById);
                                    return (
                                        <TableRow key={expense.id}>
                                            <TableCell>{formatDate(expense.date)}</TableCell>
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
                                            <TableCell>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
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
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
