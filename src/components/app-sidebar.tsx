
'use client';

import { usePathname } from 'next/navigation';
import { Home, Users, History, LogOut } from 'lucide-react';
import Link from 'next/link';
import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Logo } from '@/components/icons';
import { useAuth } from '@/contexts/auth-context';
import { Button } from './ui/button';

export default function AppSidebar() {
  const pathname = usePathname();
  const { user, signOut, loading } = useAuth();

  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/groups', label: 'Groups', icon: Users },
    { href: '/history', label: 'History', icon: History },
  ];

  if(loading) return null;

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
                isActive={pathname === item.href}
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
    </>
  );
}
