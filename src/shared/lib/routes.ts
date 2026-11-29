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

const seg = (value: string) => encodeURIComponent(value);

export const routes = {
  login: () => '/login',
  logout: () => '/logout',
  dashboard: () => '/',
  section: (name: AdminSection) => `/${name}`,
  order: (ref: string) => `/orders/${seg(ref)}`,
  customOrder: (ref: string) => `/custom-orders/${seg(ref)}`,
  customer: (id: string) => `/customers/${seg(id)}`,
  product: (id: string) => `/products/${seg(id)}`,
  newProduct: () => '/products/new',
} as const;
