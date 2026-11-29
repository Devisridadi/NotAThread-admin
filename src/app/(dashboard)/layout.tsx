import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { AdminShell } from '@/shared/layout/admin-shell';

// Admin screens are rendered per request: dates such as "today" must be current, and the session
// check will live here. TODO (API phase): require the admin session. The API enforces authorization.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await connection();
  return <AdminShell>{children}</AdminShell>;
}
