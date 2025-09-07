
"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarFooter,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { AppProvider, useApp } from '@/context/app-context';
import { Home, History, Settings, BotMessageSquare, User, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { useEffect } from 'react';


function UserProfile() {
  const { user, signOutUser, authLoading } = useApp();

  if (authLoading) {
    return null; // Or a loading skeleton
  }

  if (!user) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="w-full justify-start p-2 h-auto">
          <div className="flex items-center gap-3">
             <Avatar className="h-8 w-8">
              <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
              <AvatarFallback>{user.displayName ? user.displayName.charAt(0).toUpperCase() : <User />}</AvatarFallback>
            </Avatar>
            <div className="text-left hidden group-data-[state=expanded]:block">
              <p className="text-sm font-medium truncate">{user.displayName || 'Anonymous'}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email || 'No email'}</p>
            </div>
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" className="w-56">
        <DropdownMenuLabel>{user.displayName || 'My Account'}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOutUser}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}


export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const menuItems = [
    { href: '/', label: 'Analysis', icon: Home },
    { href: '/history', label: 'History', icon: History },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <AppProvider>
      <SidebarProvider>
        <div className="flex min-h-screen">
          <Sidebar>
            <SidebarHeader className="p-4">
              <Link href="/" className="flex items-center gap-2">
                <BotMessageSquare className="w-8 h-8 text-primary" />
                <h1 className="text-xl font-semibold hidden group-data-[state=expanded]:block">CryptoAI</h1>
              </Link>
            </SidebarHeader>
            <SidebarContent>
              <SidebarMenu>
                {menuItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.href}
                      className="w-full justify-start"
                      tooltip={item.label}
                    >
                      <Link href={item.href}>
                        <item.icon className="mr-2 h-4 w-4" />
                        <span className="hidden group-data-[state=expanded]:inline">{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarContent>
            <SidebarFooter>
              <UserProfile />
            </SidebarFooter>
          </Sidebar>
          <SidebarInset className="bg-background">
            <header className="flex items-center justify-between p-4 border-b bg-card md:hidden">
              <SidebarTrigger />
            </header>
            <main className="flex-1 p-4 md:p-6">
              <AuthGuard>
                {children}
              </AuthGuard>
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </AppProvider>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useApp();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authLoading) return; // Don't do anything while loading
    
    if (!user && pathname !== '/auth') {
      router.replace('/auth');
    } else if (user && pathname === '/auth') {
      router.replace('/');
    }
  }, [user, authLoading, router, pathname]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-full">
          <p>Loading...</p>
      </div>
    );
  }

  // If we are redirecting, don't render children
  if ((!user && pathname !== '/auth') || (user && pathname === '/auth')) {
    return null;
  }

  return <>{children}</>;
}
