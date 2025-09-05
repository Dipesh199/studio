
'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { Group, User } from '@/lib/types';
import { Users } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import CreateGroupDialog from '@/components/create-group-dialog';
import { getAllUsers } from '@/lib/users';
import { useAuth } from '@/contexts/auth-context';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getGroupsForUser } from '@/lib/groups';
import { Skeleton } from '@/components/ui/skeleton';

export default function GroupsPage() {
  const { user } = useAuth();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isCreateGroupOpen, setCreateGroupOpen] = useState(false);
  
  const groupsQuery = useMemo(() => (user ? getGroupsForUser(user.uid) : null), [user]);
  const { data: groups, loading: groupsLoading } = useFirestoreQuery(groupsQuery);

  useEffect(() => {
    async function loadUsers() {
      const users = await getAllUsers();
      setAllUsers(users);
    }
    loadUsers();
  }, []);

  if (groupsLoading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <PageHeader title="Groups">
          <Button disabled>Create Group</Button>
        </PageHeader>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
             <Card key={i}>
              <CardHeader>
                 <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-1/2" />
              </CardContent>
              <CardFooter>
                 <Skeleton className="h-4 w-1/4" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    )
  }
  
  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <PageHeader title="Groups">
        <SidebarTrigger className="hidden md:flex" />
        <Button onClick={() => setCreateGroupOpen(true)}>Create Group</Button>
      </PageHeader>
      <CreateGroupDialog 
        open={isCreateGroupOpen}
        onOpenChange={setCreateGroupOpen}
      />
       {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/20 p-12 text-center">
            <Users className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No groups yet</h3>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
              Create a group to start sharing expenses with friends.
            </p>
            <Button onClick={() => setCreateGroupOpen(true)}>Create Group</Button>
          </div>
       ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const groupMembers = group.members.map(memberId => allUsers.find(u => u.id === memberId)).filter(Boolean) as User[];
              return (
                <Link href={`/groups/${group.id}`} key={group.id} className="block hover:shadow-lg transition-shadow duration-200 rounded-lg">
                    <Card className="h-full">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-muted-foreground" />
                        {group.name}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex -space-x-2 overflow-hidden">
                        {groupMembers.map((member) => (
                            <Image
                            key={member.id}
                            src={member.avatarUrl}
                            alt={member.name}
                            width={32}
                            height={32}
                            className="inline-block rounded-full ring-2 ring-background"
                            data-ai-hint="person avatar"
                            />
                        ))}
                        </div>
                    </CardContent>
                    <CardFooter>
                        <p className="text-sm text-muted-foreground">{group.members.length} members</p>
                    </CardFooter>
                    </Card>
                </Link>
              );
            })}
          </div>
       )}
    </div>
  );
}
