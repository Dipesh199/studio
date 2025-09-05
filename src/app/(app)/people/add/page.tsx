
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getAllUsers, getUser } from '@/lib/users';
import type { User } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { UserPlus, Check, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { sendContactRequest } from '@/lib/actions';


export default function AddPeoplePage() {
    const { user: currentUser } = useAuth();
    const { toast } = useToast();
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [currentUserData, setCurrentUserData] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [inviting, setInviting] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        async function loadData() {
            if (!currentUser) return;
            setLoading(true);
            const [users, userData] = await Promise.all([
                getAllUsers(),
                getUser(currentUser.uid)
            ]);
            setAllUsers(users);
            setCurrentUserData(userData);
            setLoading(false);
        }
        loadData();
    }, [currentUser]);

    const handleInvite = async (invitee: User) => {
        if (!currentUser || !currentUserData) return;
        setInviting(invitee.id);
        try {
            await sendContactRequest(currentUserData, invitee);
            
            // Optimistically update the current user's data to reflect the pending invite
            setCurrentUserData(prev => ({
                ...prev!,
                pendingInvites: [...(prev?.pendingInvites || []), invitee.id]
            }));

            toast({
                title: 'Invite Sent',
                description: `Your invitation to ${invitee.name} has been sent.`
            });
        } catch (error) {
            console.error(error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to send invite. Please try again.'
            });
        } finally {
            setInviting(null);
        }
    };

    const filteredUsers = allUsers.filter(user => 
        user.id !== currentUser?.uid &&
        (user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         user.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (loading) {
        return (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
                <PageHeader title="Add People to Your Network" />
                <Card>
                    <CardContent className="pt-6 space-y-4">
                        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <PageHeader title="Add People to Your Network" />
            <p className="mb-4 text-muted-foreground">
                Invite people to your network to start sharing personal expenses with them.
            </p>
            <div className="mb-4">
                <Input 
                    placeholder="Search for people by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
            <Card>
                <CardContent className="pt-6">
                    <ul className="space-y-4">
                        {filteredUsers.map(user => {
                            const isContact = currentUserData?.contacts?.includes(user.id);
                            const isPending = currentUserData?.pendingInvites?.includes(user.id);
                            const isInviting = inviting === user.id;

                            return (
                                <li key={user.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Avatar>
                                            <AvatarImage src={user.avatarUrl} alt={user.name} data-ai-hint="person avatar" />
                                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-medium">{user.name}</p>
                                            <p className="text-sm text-muted-foreground">{user.email}</p>
                                        </div>
                                    </div>
                                    <Button 
                                        size="sm"
                                        onClick={() => handleInvite(user)}
                                        disabled={isContact || isPending || isInviting}
                                    >
                                        {isContact ? (
                                            <>
                                                <Check className="mr-2 h-4 w-4" /> Added
                                            </>
                                        ) : isPending ? (
                                            <>
                                                <Clock className="mr-2 h-4 w-4" /> Pending
                                            </>
                                        ) : isInviting ? 'Inviting...' : (
                                            <>
                                                <UserPlus className="mr-2 h-4 w-4" /> Invite
                                            </>
                                        )}
                                    </Button>
                                </li>
                            );
                        })}
                         {filteredUsers.length === 0 && (
                            <p className="text-center text-muted-foreground">No users found.</p>
                        )}
                    </ul>
                </CardContent>
            </Card>
        </div>
    );
}
