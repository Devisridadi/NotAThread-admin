import type { ReactNode } from 'react';
import { AdminShell } from '@/shared/layout/admin-shell';

// TODO (admin phase): require the admin session. Real authorization is enforced by the API.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
