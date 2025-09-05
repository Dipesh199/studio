
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import SaveExpenseDialog from '@/components/save-expense-dialog';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getAllUsers } from '@/lib/users';
import { getExpensesForUser } from '@/lib/expenses';
import type { Group, User, Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { calculateBalances } from '@/lib/balance';
import SettleUpDialog from '@/components/settle-up-dialog';
import { Badge } from '@/components/ui/badge';
import { getGroupsForUser } from '@/lib/groups';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

function StatusBadge({ status }: { status: Expense['status'] }) {
    switch (status) {
        case 'pending':
            return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Pending</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Rejected</Badge>;
        // We only show accepted expenses on this page, so no need for this case.
        // case 'accepted':
        //     return <Badge variant="outline" className="border-green-500 text-green-600">Accepted</Badge>;
        default:
            return null;
    }
}


export default function PersonDetailPage() {
    const { user: currentUser } = useAuth();
    const params = useParams();
    const personId = params.personId as string;

    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [person, setPerson] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaveExpenseOpen, setSaveExpenseOpen] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [isDeleteExpenseOpen, setDeleteExpenseOpen] = useState(false);
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

    const expensesQuery = useMemo(() => currentUser ? getExpensesForUser(currentUser.uid) : null, [currentUser]);
    const { data: allExpenses, loading: expensesLoading } = useFirestoreQuery(expensesQuery);

    const groupsQuery = useMemo(() => (currentUser ? getGroupsForUser(currentUser.uid) : null), [currentUser]);
    const { data: groups, loading: groupsLoading } = useFirestoreQuery(groupsQuery);
    
    useEffect(() => {
        async function fetchUsers() {
            setLoading(true);
            const usersList = await getAllUsers();
            setAllUsers(usersList);
            const personData = usersList.find(u => u.id === personId);
            setPerson(personData || null);
            setLoading(false);
        }
        fetchUsers();
    }, [personId]);

    const relevantExpenses = useMemo(() => {
        return allExpenses.filter(expense => expense.participants.includes(personId) && expense.status !== 'rejected').sort((a,b) => {
            const dateA = a.date instanceof Date ? a.date.getTime() : (typeof a.date === 'string' ? new Date(a.date).getTime() : a.date.toMillis());
            const dateB = b.date instanceof Date ? b.date.getTime() : (typeof b.date === 'string' ? new Date(b.date).getTime() : b.date.toMillis());
            return dateB - dateA;
        });
    }, [allExpenses, personId]);

    const balances = useMemo(() => {
      if (!currentUser || !allExpenses.length || !allUsers.length || !groups) return [];
      return calculateBalances(currentUser.uid, allExpenses, allUsers, groups);
    }, [currentUser, allExpenses, allUsers, groups]);
    
    const balanceWithPerson = useMemo(() => {
        return balances.find(b => b.userId === personId);
    }, [balances, personId]);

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


    if (loading || expensesLoading || groupsLoading || !currentUser || !person) {
        return (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
                 <PageHeader title={<Skeleton className="h-8 w-48" />} >
                     <Skeleton className="h-10 w-32" />
                 </PageHeader>
                <div className="grid gap-6 md:grid-cols-3">
                    <Card className="md:col-span-1">
                        <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
                        <CardContent><Skeleton className="h-10 w-full" /></CardContent>
                    </Card>
                    <Card className="md:col-span-2">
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
            <PageHeader title={`History with ${person.name}`}>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={handleAddExpense}>Add Expense</Button>
                    {balanceWithPerson && (
                         <SettleUpDialog 
                            currentUser={allUsers.find(u => u.id === currentUser.uid)!}
                            otherUser={person}
                            amount={balanceWithPerson.amount}
                            type={balanceWithPerson.type}
                        />
                    )}
                </div>
            </PageHeader>
            
            <SaveExpenseDialog
                open={isSaveExpenseOpen}
                onOpenChange={setSaveExpenseOpen}
                groups={groups}
                users={allUsers}
                currentUserId={currentUser.uid}
                expenseToEdit={expenseToEdit}
                defaultPersonalUserId={person.id}
            />

            {expenseToDelete && (
                <DeleteExpenseDialog
                    expense={expenseToDelete}
                    open={isDeleteExpenseOpen}
                    onOpenChange={setDeleteExpenseOpen}
                />
            )}


            <div className="grid gap-8 md:grid-cols-3">
                <Card className="md:col-span-1">
                    <CardHeader>
                        <CardTitle>Balance Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center gap-4">
                        <Avatar className="h-24 w-24">
                            <AvatarImage src={person.avatarUrl} alt={person.name} data-ai-hint="person avatar" />
                            <AvatarFallback>{person.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="text-center">
                            {balanceWithPerson ? (
                                <>
                                    <p className={`text-2xl font-bold ${balanceWithPerson.type === 'owesYou' ? 'text-green-600' : 'text-red-600'}`}>
                                       {formatCurrency(balanceWithPerson.amount)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {balanceWithPerson.type === 'owesYou' ? `${person.name} owes you` : `You owe ${person.name}`}
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="text-2xl font-bold">
                                       {formatCurrency(0)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">You are all settled up!</p>
                                </>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Shared Expense History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {relevantExpenses.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No shared expenses with {person.name}.</p>
                        ) : (
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Description</TableHead>
                                        <TableHead>Paid By</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead className="w-[50px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {relevantExpenses.map((expense) => {
                                        const payer = allUsers.find((u) => u.id === expense.paidById);
                                        const isPersonal = expense.groupId === 'personal';
                                        const group = isPersonal ? null : groups.find((g) => g.id === expense.groupId);
                                        const canEdit = expense.status === 'pending' && expense.paidById === currentUser.uid;
                                        const canDelete = expense.paidById === currentUser.uid;
                                        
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
                                                         {expense.status !== 'accepted' && <StatusBadge status={expense.status} />}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        {payer && (
                                                            <Image src={payer.avatarUrl} alt={payer.name} width={24} height={24} className="rounded-full" data-ai-hint="person avatar"/>
                                                        )}
                                                        <span>{payer?.id === currentUser.uid ? 'You' : payer?.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>{formatDate(expense.date)}</TableCell>
                                                <TableCell className="text-right font-mono">{formatCurrency(expense.amount)}</TableCell>
                                                <TableCell>
                                                    {(canEdit || canDelete) && (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                                    <span className="sr-only">Open menu</span>
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </Button>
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
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
