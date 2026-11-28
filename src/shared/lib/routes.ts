/** Admin app paths. Never hard-code a path in a component. */
export type AdminSection =
  | 'products'
  | 'collections'
  | 'orders'
  | 'custom-orders'
  | 'customers'
  | 'inventory'
  | 'materials'
  | 'offers'
  | 'delivery'
  | 'reviews'
  | 'content'
  | 'settings'
  | 'enquiries'
  | 'email-log'
  | 'reports'
  | 'audit-logs';

export const routes = {
  login: () => '/login',
  dashboard: () => '/',
  section: (name: AdminSection) => `/${name}`,
} as const;
