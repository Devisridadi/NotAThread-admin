import { redirect, unstable_rethrow } from 'next/navigation';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { getPictures } from '@/modules/catalog';
import { AdminShell } from '@/shared/layout/admin-shell';
import { currentAdmin } from '@/shared/lib/current-admin';
import { routes } from '@/shared/lib/routes';
import { ProductPictures } from '@/shared/ui/product-picture';

// Admin screens are rendered per request: dates such as "today" must be current, and the session is
// checked again here in case the proxy ever misses a path. The API will enforce authorization.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await connection();
  const admin = await currentAdmin();
  if (!admin) redirect(routes.login());
  // Pictures are decoration: a screen still works with initials if they cannot be read.
  const pictures = await getPictures().catch((error: unknown) => {
    unstable_rethrow(error);
    return {};
  });
  return (
    <ProductPictures pictures={pictures}>
      <AdminShell user={admin.user}>{children}</AdminShell>
    </ProductPictures>
  );
}
