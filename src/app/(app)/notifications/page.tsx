
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getNotificationsForUser, markNotificationAsRead } from '@/lib/notifications';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Notification, User, Group } from '@/lib/types';
import { BellOff } from 'lucide-react';
import { ActivityFeed } from '@/components/activity-feed';
import { getAllUsers } from '@/lib/users';
import { getGroupsForUser } from '@/lib/groups';


export default function NotificationsPage() {
    const { user } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [groups, setGroups] = useState<Group[]>([]);
    
    const notificationsQuery = useMemo(() => (user ? getNotificationsForUser(user.uid) : null), [user]);
    const { data: notifications, loading: notificationsLoading } = useFirestoreQuery<Notification>(notificationsQuery);
    
    const groupsQuery = useMemo(() => (user ? getGroupsForUser(user.uid) : null), [user]);
    const { data: groupData, loading: groupsLoading } = useFirestoreQuery<Group>(groupsQuery);

    useEffect(() => {
        const fetchUsersAndGroups = async () => {
          const [userList, groupList] = await Promise.all([
            getAllUsers(),
            // A bit redundant, but ensures we have all groups for context
            // In a larger app, this might be optimized
          ]);
          setUsers(await getAllUsers());
          setGroups(groupData);
        };
        fetchUsersAndGroups();
    }, [groupData]);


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

    const loading = notificationsLoading || users.length === 0 || groupsLoading;

    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <PageHeader title="Notifications" />

            <Card>
                <CardContent className="pt-6">
                    {loading ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <BellOff className="h-16 w-16 text-muted-foreground" />
                            <h3 className="mt-4 text-xl font-semibold">No notifications</h3>
                            <p className="text-muted-foreground mt-2">You're all caught up!</p>
                        </div>
                    ) : (
                       <ActivityFeed notifications={notifications} users={users} groups={groups} />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
