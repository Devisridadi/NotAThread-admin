import { routes } from '@/shared/lib/routes';

export const ADMIN_NAV = [
  { label: 'Dashboard', href: routes.dashboard() },
  { label: 'Orders', href: routes.section('orders') },
  { label: 'Custom orders', href: routes.section('custom-orders') },
  { label: 'Products', href: routes.section('products') },
  { label: 'Collections', href: routes.section('collections') },
  { label: 'Inventory', href: routes.section('inventory') },
  { label: 'Materials', href: routes.section('materials') },
  { label: 'Customers', href: routes.section('customers') },
  { label: 'Offers', href: routes.section('offers') },
  { label: 'Delivery', href: routes.section('delivery') },
  { label: 'Reviews', href: routes.section('reviews') },
  { label: 'Content', href: routes.section('content') },
  { label: 'Enquiries', href: routes.section('enquiries') },
  { label: 'Email log', href: routes.section('email-log') },
  { label: 'Reports', href: routes.section('reports') },
  { label: 'Audit logs', href: routes.section('audit-logs') },
  { label: 'Settings', href: routes.section('settings') },
];
