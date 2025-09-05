
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { Group, User } from '@/lib/types';
import { Users } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import CreateGroupDialog from '@/components/create-group-dialog';
import { getAllUsers } from '@/lib/users';

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isCreateGroupOpen, setCreateGroupOpen] = useState(false);

  useEffect(() => {
    async function loadUsers() {
      const users = await getAllUsers();
      setAllUsers(users);
    }
    loadUsers();
  }, []);

  const handleGroupCreated = (newGroup: Group) => {
    setGroups(prevGroups => [...prevGroups, newGroup]);
  };
  
  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <PageHeader title="Groups">
        <SidebarTrigger className="hidden md:flex" />
        <Button onClick={() => setCreateGroupOpen(true)}>Create Group</Button>
      </PageHeader>
      <CreateGroupDialog 
        open={isCreateGroupOpen}
        onOpenChange={setCreateGroupOpen}
        onGroupCreated={handleGroupCreated}
      />
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => {
          const groupMembers = group.members.map(memberId => allUsers.find(u => u.id === memberId)).filter(Boolean) as User[];
          return (
            <Card key={group.id}>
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
          );
        })}
      </div>
    </div>
  );
}
