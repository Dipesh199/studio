
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getAllUsers, addUserToContacts, getUser } from '@/lib/users';
import type { User } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { UserPlus, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function AddPeoplePage() {
    const { user: currentUser } = useAuth();
    const { toast } = useToast();
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [currentUserData, setCurrentUserData] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState<string | null>(null);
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

    const handleAddContact = async (contactId: string) => {
        if (!currentUser) return;
        setAdding(contactId);
        try {
            await addUserToContacts(currentUser.uid, contactId);
            // Manually update local state to give instant feedback
            setCurrentUserData(prev => ({
                ...prev!,
                contacts: [...(prev?.contacts || []), contactId]
            }));
            const contact = allUsers.find(u => u.id === contactId);
            toast({
                title: 'Contact Added',
                description: `${contact?.name} has been added to your network.`
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to add contact.'
            });
        } finally {
            setAdding(null);
        }
    };

    const filteredUsers = allUsers.filter(user => 
        user.id !== currentUser?.uid &&
        (user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         user.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (loading) {
        return (
            <div>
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
        <div>
            <PageHeader title="Add People to Your Network" />
            <p className="mb-4 text-muted-foreground">
                Add people to your network to start sharing personal expenses with them.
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
                            const isAdding = adding === user.id;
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
                                        onClick={() => handleAddContact(user.id)}
                                        disabled={isContact || isAdding}
                                    >
                                        {isContact ? (
                                            <>
                                                <Check className="mr-2 h-4 w-4" /> Added
                                            </>
                                        ) : isAdding ? 'Adding...' : (
                                            <>
                                                <UserPlus className="mr-2 h-4 w-4" /> Add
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
