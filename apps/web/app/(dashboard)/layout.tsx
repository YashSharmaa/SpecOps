import type React from 'react';
import { currentUser } from '@clerk/nextjs';
import { UserButton } from '@clerk/nextjs';
import Link from 'next/link';
import { NotificationsPanel } from '@/components/notifications/notifications-panel';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-white">
        <div className="container flex h-16 items-center px-4">
          <Link href="/workspaces" className="flex items-center space-x-2">
            <span className="text-xl font-bold">SpecOrchestrator</span>
          </Link>

          <nav className="ml-auto flex items-center space-x-4">
            <Link
              href="/workspaces"
              className="text-sm font-medium transition-colors hover:text-primary"
            >
              Workspaces
            </Link>
            <Link
              href="/settings"
              className="text-sm font-medium transition-colors hover:text-primary"
            >
              Settings
            </Link>
            {user && <NotificationsPanel userId={user.id} />}
            <UserButton afterSignOutUrl="/" />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8 px-4">{children}</main>
    </div>
  );
}
