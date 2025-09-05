
'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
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

function ContactInviteNotification({ notification }: { notification: Notification }) {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isActioning, setIsActioning] = useState(false);
    const data = notification.data as ContactInviteData;
    const currentUserId = user!.uid;

    const handleAction = async (action: 'accept' | 'decline') => {
        setIsActioning(true);
        try {
            await handleContactRequest(notification.id, data.fromUserId, currentUserId, action);
            await markNotificationAsRead(notification.id);
            toast({
                title: `Invitation ${action === 'accept' ? 'Accepted' : 'Declined'}`,
                description: `You have ${action === 'accept' ? 'added' : 'declined'} ${data.fromUserName}.`,
            });
        } catch (error) {
             toast({ title: 'Error', description: `Failed to ${action} invitation.`, variant: 'destructive' });
        } finally {
            setIsActioning(false);
        }
    }

    return (
        <div className={cn("flex items-center justify-between p-4 rounded-lg transition-colors", !notification.read && 'bg-accent/40')}>
            <div className="flex items-start gap-4">
                <Image 
                    src={data.fromUserAvatar} 
                    alt={data.fromUserName} 
                    width={40} 
                    height={40} 
                    className="rounded-full"
                    data-ai-hint="person avatar"
                />
                <div>
                    <p className="font-medium">
                        <span className="font-bold">{data.fromUserName}</span> wants to connect with you.
                    </p>
                    <p className="text-muted-foreground">Accepting will add them to your expense network.</p>
                </div>
            </div>
             <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => handleAction('accept')} disabled={isActioning}>
                    <Check className="mr-2 h-4 w-4" /> Accept
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleAction('decline')} disabled={isActioning}>
                    <X className="mr-2 h-4 w-4" /> Decline
                </Button>
            </div>
        </div>
    )
}


function ExpenseInviteNotification({ notification }: { notification: Notification }) {
    const { user } = useAuth();
    const { toast } = useToast();
    const [isActioning, setIsActioning] = useState(false);
    const data = notification.data as ExpenseInviteData;
    const currentUserId = user!.uid;

    const handleApprove = async () => {
        setIsActioning(true);
        try {
            await approveExpense(data.expenseId, currentUserId);
            await markNotificationAsRead(notification.id);
            toast({ title: 'Expense Approved', description: 'The expense has been added to your balance.' });
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to approve expense.', variant: 'destructive' });
        } finally {
            setIsActioning(false);
        }
    };

    const handleReject = async () => {
        setIsActioning(true);
        try {
            await rejectExpense(data.expenseId, currentUserId);
            await markNotificationAsRead(notification.id);
            toast({ title: 'Expense Rejected' });
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to reject expense.', variant: 'destructive' });
        } finally {
            setIsActioning(false);
        }
    };

    return (
        <div className={cn("flex items-center justify-between p-4 rounded-lg transition-colors", !notification.read && 'bg-accent/40')}>
            <div className="flex items-start gap-4">
                <Image 
                    src={data.fromUserAvatar} 
                    alt={data.fromUserName} 
                    width={40} 
                    height={40} 
                    className="rounded-full"
                    data-ai-hint="person avatar"
                />
                <div>
                    <p className="font-medium">
                        <span className="font-bold">{data.fromUserName}</span> invited you to an expense:
                    </p>
                    <p className="text-muted-foreground">"{data.expenseDescription}"</p>
                     <p className="text-sm font-semibold mt-1">Your share: {formatCurrency(data.amount)}</p>
                </div>
            </div>
             <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleApprove} disabled={isActioning}>
                    <Check className="mr-2 h-4 w-4" /> Accept
                </Button>
                <Button size="sm" variant="outline" onClick={handleReject} disabled={isActioning}>
                    <X className="mr-2 h-4 w-4" /> Reject
                </Button>
            </div>
        </div>
    )
}

export default function NotificationsPage() {
    const { user } = useAuth();
    const notificationsQuery = useMemo(() => (user ? getNotificationsForUser(user.uid) : null), [user]);
    const { data: notifications, loading } = useFirestoreQuery<Notification>(notificationsQuery);
    
    useEffect(() => {
        // Mark notifications as read when the page is viewed
        if (notifications.length > 0) {
            notifications.forEach(n => {
                if (!n.read) {
                    markNotificationAsRead(n.id);
                }
            })
        }
    }, [notifications]);

    const sortedNotifications = useMemo(() => {
        return [...notifications].sort((a, b) => {
            const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : (typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : a.createdAt.toMillis());
            const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : (typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : b.createdAt.toMillis());
            return dateB - dateA;
        });
    }, [notifications]);

    const unreadNotifications = useMemo(() => {
        return sortedNotifications.filter(n => !n.read);
    }, [sortedNotifications]);
    
    const readNotifications = useMemo(() => {
        return sortedNotifications.filter(n => n.read);
    }, [sortedNotifications]);


    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <PageHeader title="Notifications" />

            <Card>
                <CardContent className="pt-6">
                    {loading ? (
                        <div className="space-y-4">
                            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
                        </div>
                    ) : sortedNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <BellOff className="h-16 w-16 text-muted-foreground" />
                            <h3 className="mt-4 text-xl font-semibold">No notifications</h3>
                            <p className="text-muted-foreground mt-2">You're all caught up!</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {unreadNotifications.length > 0 && (
                                <div className="space-y-2">
                                     <h3 className="text-lg font-semibold">New</h3>
                                     <ul className="space-y-2">
                                       {unreadNotifications.map(notification => (
                                           <li key={notification.id}>
                                               {notification.type === 'expense_invite' && (
                                                   <ExpenseInviteNotification notification={notification} />
                                               )}
                                               {notification.type === 'contact_invite' && (
                                                   <ContactInviteNotification notification={notification} />
                                               )}
                                           </li>
                                       ))}
                                    </ul>
                                </div>
                            )}

                             {readNotifications.length > 0 && (
                                <div className="space-y-2">
                                     <h3 className="text-lg font-semibold text-muted-foreground">Read</h3>
                                     <ul className="space-y-2 opacity-60">
                                       {readNotifications.map(notification => (
                                           <li key={notification.id}>
                                               {notification.type === 'expense_invite' && (
                                                   <ExpenseInviteNotification notification={notification} />
                                               )}
                                                {notification.type === 'contact_invite' && (
                                                   <ContactInviteNotification notification={notification} />
                                               )}
                                           </li>
                                       ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
