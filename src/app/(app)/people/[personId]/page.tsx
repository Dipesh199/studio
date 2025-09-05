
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
import AddExpenseDialog from '@/components/add-expense-dialog';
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
import { CircleDollarSign } from 'lucide-react';


function formatCurrency(amount: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
}

export default function PersonDetailPage() {
    const { user: currentUser } = useAuth();
    const params = useParams();
    const personId = params.personId as string;

    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [person, setPerson] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAddExpenseOpen, setAddExpenseOpen] = useState(false);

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
        return allExpenses.filter(expense => expense.participants.includes(personId));
    }, [allExpenses, personId]);

    const balances = useMemo(() => {
      if (!currentUser || !allExpenses.length || !allUsers.length || !groups) return [];
      return calculateBalances(currentUser.uid, allExpenses, allUsers, groups);
    }, [currentUser, allExpenses, allUsers, groups]);
    
    const balanceWithPerson = useMemo(() => {
        return balances.find(b => b.userId === personId);
    }, [balances, personId]);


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
                    <Button variant="outline" onClick={() => setAddExpenseOpen(true)}>Add Expense</Button>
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
            
            <AddExpenseDialog
                open={isAddExpenseOpen}
                onOpenChange={setAddExpenseOpen}
                groups={groups}
                users={allUsers}
                currentUserId={currentUser.uid}
            />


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
                            <ul className="space-y-4">
                            {relevantExpenses.map((expense) => {
                                const payer = allUsers.find((u) => u.id === expense.paidById);
                                const isPersonal = expense.groupId === 'personal';
                                const group = isPersonal ? null : groups.find((g) => g.id === expense.groupId);
                                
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
                                            {payer?.id === currentUser.uid ? 'You' : payer?.name} paid {formatCurrency(expense.amount)}
                                        </p>
                                    </div>
                                    </div>
                                    <div className="text-right">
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
        </div>
    );
}

