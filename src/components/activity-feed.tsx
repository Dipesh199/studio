
'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { markNotificationAsRead } from '@/lib/notifications';
import type { Notification, ContactInviteData, ExpenseNotificationData, User, Group } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Check, X, Users, UserPlus, HandCoins } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Timestamp } from 'firebase/firestore';
import { handleContactRequest } from '@/lib/actions';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@/components/ui/table';

function formatDate(date: string | Date | Timestamp): string {
    if (!date) return '';
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSeconds < 60) return `${diffSeconds}s ago`;
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return `yesterday`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return d.toLocaleDateString();
}


function NotificationIcon({ type }: { type: Notification['type'] }) {
    switch (type) {
        case 'contact_invite':
            return <div className="p-2 bg-blue-100 rounded-full"><UserPlus className="h-5 w-5 text-blue-600" /></div>;
        case 'expense_added':
            return <div className="p-2 bg-green-100 rounded-full"><HandCoins className="h-5 w-5 text-green-600" /></div>;
        case 'expense_updated':
        case 'expense_deleted':
            return <div className="p-2 bg-gray-100 rounded-full"><Users className="h-5 w-5 text-gray-600" /></div>;
        default:
            return <div className="p-2 bg-gray-100 rounded-full"><Users className="h-5 w-5 text-gray-600" /></div>;
    }
}

function ContactInviteActions({ notification }: { notification: Notification }) {
    const { user } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [actionTaken, setActionTaken] = useState<'accepted' | 'declined' | null>(null);
    const [isActioning, setIsActioning] = useState(false);
    const currentUserId = user!.uid;
    const data = notification.data as ContactInviteData;
    
    const handleAction = async (action: 'accept' | 'decline') => {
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
    }

    if (actionTaken) {
         return (
            <div className={`flex items-center justify-end gap-2 font-medium ${actionTaken === 'accepted' ? 'text-green-600' : 'text-red-600'}`}>
                {actionTaken === 'accepted' ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                {actionTaken.charAt(0).toUpperCase() + actionTaken.slice(1)}
            </div>
        );
    }
    
    return (
        <div className="flex items-center justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => handleAction('accept')} disabled={isActioning}>
                <Check className="mr-2 h-4 w-4" /> Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleAction('decline')} disabled={isActioning}>
                <X className="mr-2 h-4 w-4" /> Decline
            </Button>
        </div>
    );
}

function getNotificationMessage(notification: Notification, users: User[], groups: Group[]) {
    const { type, data } = notification;
    const fromUser = users.find(u => u.id === data.fromUserId);
    if (!fromUser) return { message: 'An update occurred.', details: '' };

    switch (type) {
        case 'contact_invite':
            return { message: <strong>{fromUser.name}</strong>, details: 'wants to connect with you.' };
        case 'expense_added':
        case 'expense_updated':
        case 'expense_deleted': {
            const expenseData = data as ExpenseNotificationData;
            const group = expenseData.groupId === 'personal' ? null : groups.find(g => g.id === expenseData.groupId);
            const actionText = type.split('_')[1]; // added, updated, deleted

            let details = '';
            if (group) {
                details = ` in group "${group.name}"`;
            } else if (expenseData.isPersonal) {
                details = ' with you';
            }
            
            return {
                message: <><strong>{fromUser.name}</strong> {actionText} an expense</>,
                details: <>"{expenseData.expenseDescription}"{details}</>
            }
        }
        default:
             return { message: 'An update occurred.', details: '' };
    }
}


function NotificationRow({ notification, users, groups }: { notification: Notification, users: User[], groups: Group[] }) {
    const { message, details } = getNotificationMessage(notification, users, groups);

    return (
        <TableRow className={cn(!notification.read && 'bg-accent/40 hover:bg-accent/50')}>
             <TableCell className="w-[50px] p-2">
                <NotificationIcon type={notification.type} />
            </TableCell>
            <TableCell className="p-2">
                <div>
                    <p className="font-medium">{message}</p>
                    <p className="text-sm text-muted-foreground">{details}</p>
                </div>
            </TableCell>
             <TableCell className="text-muted-foreground p-2 text-right">
                {formatDate(notification.createdAt)}
            </TableCell>
            <TableCell className="text-right p-2">
                {notification.type === 'contact_invite' && <ContactInviteActions notification={notification} />}
            </TableCell>
        </TableRow>
    );
}


export function ActivityFeed({ notifications, users, groups }: { notifications: Notification[], users: User[], groups: Group[] }) {
    // Sort notifications client-side to avoid complex Firestore queries
    const sortedNotifications = useMemo(() => {
        return [...notifications].sort((a, b) => {
            const dateA = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : new Date(a.createdAt as string).getTime();
            const dateB = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : new Date(b.createdAt as string).getTime();
            return dateB - dateA;
        });
    }, [notifications]);

    return (
        <Table>
            <TableBody>
                {sortedNotifications.map(notification => (
                    <NotificationRow key={notification.id} notification={notification} users={users} groups={groups} />
                ))}
            </TableBody>
        </Table>
    );
}
