
'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getNotificationsForUser, markNotificationAsRead } from '@/lib/notifications';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Notification, ExpenseInviteData, ContactInviteData } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { approveExpense, rejectExpense } from '@/lib/expenses';
import { useToast } from '@/hooks/use-toast';
import { BellOff, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Timestamp } from 'firebase/firestore';
import { handleContactRequest } from '@/lib/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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


function NotificationRow({ notification }: { notification: Notification }) {
    const { user } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [actionTaken, setActionTaken] = useState<'accepted' | 'declined' | null>(null);
    const [isActioning, setIsActioning] = useState(false);
    const currentUserId = user!.uid;

    const handleExpenseAction = async (action: 'approve' | 'reject') => {
        const data = notification.data as ExpenseInviteData;
        setIsActioning(true);
        try {
            if (action === 'approve') {
                await approveExpense(data.expenseId, currentUserId);
            } else {
                await rejectExpense(data.expenseId, currentUserId);
            }
            await markNotificationAsRead(notification.id);
            toast({ title: `Expense ${action === 'approve' ? 'Approved' : 'Rejected'}` });
        } catch (error) {
            toast({ title: 'Error', description: `Failed to ${action} expense.`, variant: 'destructive' });
        } finally {
            setIsActioning(false);
        }
    };

    const handleContactAction = async (action: 'accept' | 'decline') => {
        const data = notification.data as ContactInviteData;
        setIsActioning(true);
        try {
            await handleContactRequest(notification.id, data.fromUserId, currentUserId, action);
            await markNotificationAsRead(notification.id);
            setActionTaken(action === 'accept' ? 'accepted' : 'declined');

            if (action === 'accept') {
                 toast({
                    title: 'Invitation Accepted',
                    description: `You are now connected with ${data.fromUserName}.`,
                });
                router.push(`/people/${data.fromUserId}`);
            } else {
                 toast({
                    title: 'Invitation Declined',
                });
            }
        } catch (error) {
             toast({ title: 'Error', description: `Failed to ${action} invitation.`, variant: 'destructive' });
             setIsActioning(false);
        }
        // No finally block for isActioning, as we want buttons to stay disabled.
    }
    
    const data = notification.data;
    const fromUser = 'fromUserName' in data ? { name: data.fromUserName, avatar: data.fromUserAvatar } : null;

    return (
        <TableRow className={cn(!notification.read && 'bg-accent/40 hover:bg-accent/50')}>
            <TableCell>
                 {fromUser && (
                    <div className="flex items-center gap-3">
                        <Image 
                            src={fromUser.avatar} 
                            alt={fromUser.name} 
                            width={32} 
                            height={32} 
                            className="rounded-full"
                            data-ai-hint="person avatar"
                        />
                        <span className="font-medium">{fromUser.name}</span>
                    </div>
                )}
            </TableCell>
            <TableCell>
                {notification.type === 'contact_invite' && (
                    <p>Wants to connect with you.</p>
                )}
                {notification.type === 'expense_invite' && (
                    <p>
                        Invited you to an expense: <span className="font-medium">"{(data as ExpenseInviteData).expenseDescription}"</span> for <span className="font-semibold">{formatCurrency((data as ExpenseInviteData).amount)}</span>
                    </p>
                )}
            </TableCell>
             <TableCell className="text-muted-foreground">
                {formatDate(notification.createdAt)}
            </TableCell>
            <TableCell className="text-right">
                {notification.type === 'contact_invite' && !actionTaken && (
                     <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleContactAction('accept')} disabled={isActioning}>
                            <Check className="mr-2 h-4 w-4" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleContactAction('decline')} disabled={isActioning}>
                            <X className="mr-2 h-4 w-4" /> Decline
                        </Button>
                    </div>
                )}
                 {notification.type === 'expense_invite' && (
                     <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleExpenseAction('approve')} disabled={isActioning}>
                            <Check className="mr-2 h-4 w-4" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleExpenseAction('reject')} disabled={isActioning}>
                            <X className="mr-2 h-4 w-4" /> Reject
                        </Button>
                    </div>
                )}
                {actionTaken === 'accepted' && (
                    <div className="flex items-center justify-end gap-2 text-green-600 font-medium">
                        <Check className="h-4 w-4" /> Accepted
                    </div>
                )}
                {actionTaken === 'declined' && (
                     <div className="flex items-center justify-end gap-2 text-red-600 font-medium">
                        <X className="h-4 w-4" /> Declined
                    </div>
                )}
            </TableCell>
        </TableRow>
    )
}


export default function NotificationsPage() {
    const { user } = useAuth();
    const notificationsQuery = useMemo(() => (user ? getNotificationsForUser(user.uid) : null), [user]);
    const { data: notifications, loading } = useFirestoreQuery<Notification>(notificationsQuery);
    
    useEffect(() => {
        // Mark notifications as read when the page is viewed
        if (notifications.length > 0) {
            const unread = notifications.filter(n => !n.read);
            if (unread.length > 0) {
                 // Delay marking as read slightly so user sees the "new" state
                setTimeout(() => {
                    unread.forEach(n => markNotificationAsRead(n.id));
                }, 1000);
            }
        }
    }, [notifications]);

    const sortedNotifications = useMemo(() => {
        return [...notifications].sort((a, b) => {
            // Prioritize unread notifications, then sort by date
            if (a.read !== b.read) {
                return a.read ? 1 : -1;
            }
            const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : (typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : a.createdAt.toMillis());
            const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : (typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : b.createdAt.toMillis());
            return dateB - dateA;
        });
    }, [notifications]);


    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <PageHeader title="Notifications" />

            <Card>
                <CardContent className="pt-0">
                    {loading ? (
                        <div className="space-y-4 pt-6">
                            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                        </div>
                    ) : sortedNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <BellOff className="h-16 w-16 text-muted-foreground" />
                            <h3 className="mt-4 text-xl font-semibold">No notifications</h3>
                            <p className="text-muted-foreground mt-2">You're all caught up!</p>
                        </div>
                    ) : (
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>From</TableHead>
                                    <TableHead>Request</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedNotifications.map(notification => (
                                    <NotificationRow key={notification.id} notification={notification} />
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
