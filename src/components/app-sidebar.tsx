
'use client';

import { usePathname } from 'next/navigation';
import { Home, Users, History, LogOut, Handshake, Plus } from 'lucide-react';
import Link from 'next/link';
import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupAction,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Logo } from '@/components/icons';
import { useAuth } from '@/contexts/auth-context';
import { Button } from './ui/button';
import { useFirestoreQuery } from '@/hooks/use-firestore-query';
import { getExpensesForUser } from '@/lib/expenses';
import { useEffect, useMemo, useState } from 'react';
import { getAllUsers } from '@/lib/users';
import type { User, Expense, Group } from '@/lib/types';
import { calculateBalances } from '@/lib/balance';
import { getGroupsForUser } from '@/lib/groups';
import { Skeleton } from './ui/skeleton';
import SaveExpenseDialog from './save-expense-dialog';

export default function AppSidebar() {
  const pathname = usePathname();
  const { user, signOut, loading } = useAuth();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isAddPersonalExpenseOpen, setAddPersonalExpenseOpen] = useState(false);

  const expensesQuery = useMemo(() => (user ? getExpensesForUser(user.uid) : null), [user]);
  const { data: expenses, loading: expensesLoading } = useFirestoreQuery(expensesQuery);
  const groupsQuery = useMemo(() => (user ? getGroupsForUser(user.uid) : null), [user]);
  const { data: groups, loading: groupsLoading } = useFirestoreQuery(groupsQuery);


  useEffect(() => {
    async function loadUsers() {
      const users = await getAllUsers();
      setAllUsers(users);
    }
    loadUsers();
  }, []);

  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/groups', label: 'Groups', icon: Users },
    { href: '/history', label: 'History', icon: History },
  ];

  const peopleWithWhomIHaveExpenses = useMemo(() => {
    if (!user || !expenses.length || !allUsers.length) return [];
    
    const relatedUserIds = new Set<string>();
    expenses.forEach(expense => {
      // For personal 'payment' expenses, only add the other participant
      if (expense.description.startsWith('Payment from')) {
         const otherPerson = expense.participants.find(p => p !== user.uid);
         if(otherPerson) relatedUserIds.add(otherPerson);
      } else {
         expense.participants.forEach(id => relatedUserIds.add(id));
         relatedUserIds.add(expense.paidById);
      }
    });

    relatedUserIds.delete(user.uid);
    
    return allUsers.filter(u => relatedUserIds.has(u.id));

  }, [user, expenses, allUsers]);

  const balances = useMemo(() => {
      if (!user || !expenses.length || !allUsers.length || !groups) return [];
      return calculateBalances(user.uid, expenses, allUsers, groups);
  }, [user, expenses, allUsers, groups]);


  if(loading || !user) return null;

  const getBalanceTypeForUser = (userId: string) => {
    const balance = balances.find(b => b.userId === userId);
    return balance?.type;
  }

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Logo className="size-8 text-sidebar-primary" />
          <span className="text-lg font-semibold text-sidebar-foreground">SplitEase</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(item.href)}
                tooltip={{ children: item.label }}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        <Separator className="my-2" />
        <SidebarGroup>
             <SidebarGroupLabel className="flex items-center justify-between">
                <div className='flex items-center gap-2'>
                    <Handshake />
                    People
                </div>
                 <SidebarGroupAction asChild>
                    <button onClick={() => setAddPersonalExpenseOpen(true)} aria-label="Add person to expense network">
                        <Plus />
                    </button>
                </SidebarGroupAction>
            </SidebarGroupLabel>
            <SidebarMenu>
                {expensesLoading || groupsLoading ? (
                  <>
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </>
                ) : (
                  peopleWithWhomIHaveExpenses.map(person => {
                    const balanceType = getBalanceTypeForUser(person.id);
                    return (
                        <SidebarMenuItem key={person.id}>
                             <Link href={`/people/${person.id}`} className="flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                                <Avatar className="size-6">
                                    <AvatarImage src={person.avatarUrl} />
                                    <AvatarFallback>{person.name[0]}</AvatarFallback>
                                </Avatar>
                                <span className="flex-1 truncate">{person.name}</span>
                                {balanceType === 'owesYou' && <div className="h-2 w-2 rounded-full bg-green-500" title="Owes you" />}
                                {balanceType === 'youOwe' && <div className="h-2 w-2 rounded-full bg-red-500" title="You owe" />}
                            </Link>
                        </SidebarMenuItem>
                    )
                  })
                )}
            </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Separator className="my-2" />
        {user ? (
             <div className="flex items-center gap-3 p-2">
                <Avatar className="size-9">
                    {user.photoURL && <AvatarImage src={user.photoURL} alt={user.displayName || 'User'} />}
                    <AvatarFallback>{user.displayName?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                    <p className="truncate text-sm font-medium text-sidebar-foreground">
                    {user.displayName}
                    </p>
                    <p className="truncate text-xs text-sidebar-foreground/70">
                    {user.email}
                    </p>
                </div>
                <button onClick={signOut} className="text-sidebar-foreground/70 hover:text-sidebar-foreground">
                    <LogOut className="size-5" />
                </button>
            </div>
        ) : (
            <div className="p-2">
                <Button asChild className="w-full">
                    <Link href="/login">Log In</Link>
                </Button>
            </div>
        )}
      </SidebarFooter>
       <SaveExpenseDialog
        open={isAddPersonalExpenseOpen}
        onOpenChange={setAddPersonalExpenseOpen}
        groups={[]}
        users={allUsers}
        currentUserId={user.uid}
        defaultToPersonal
      />
    </>
  );
}
