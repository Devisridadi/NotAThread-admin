import {
  BarChart3,
  Boxes,
  FileClock,
  FolderTree,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  Package,
  PencilRuler,
  Scissors,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Truck,
  Users,
  Inbox,
  Newspaper,
} from 'lucide-react';
import { routes } from '@/shared/lib/routes';

export interface NavLink {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  links: NavLink[];
}

export const ADMIN_NAV: NavGroup[] = [
  {
    label: 'Overview',
    links: [
      { label: 'Dashboard', href: routes.dashboard(), icon: LayoutDashboard },
      { label: 'Reports', href: routes.section('reports'), icon: BarChart3 },
    ],
  },
  {
    label: 'Sales',
    links: [
      { label: 'Orders', href: routes.section('orders'), icon: ShoppingBag },
      { label: 'Custom orders', href: routes.section('custom-orders'), icon: PencilRuler },
      { label: 'Customers', href: routes.section('customers'), icon: Users },
      { label: 'Delivery', href: routes.section('delivery'), icon: Truck },
      { label: 'Offers', href: routes.section('offers'), icon: Tag },
    ],
  },
  {
    label: 'Catalogue',
    links: [
      { label: 'Products', href: routes.section('products'), icon: Package },
      { label: 'Collections', href: routes.section('collections'), icon: FolderTree },
      { label: 'Inventory', href: routes.section('inventory'), icon: Boxes },
      { label: 'Materials', href: routes.section('materials'), icon: Scissors },
    ],
  },
  {
    label: 'Customers say',
    links: [
      { label: 'Reviews', href: routes.section('reviews'), icon: Star },
      { label: 'Enquiries', href: routes.section('enquiries'), icon: Inbox },
    ],
  },
  {
    label: 'Website',
    links: [
      { label: 'Content', href: routes.section('content'), icon: Newspaper },
      { label: 'Settings', href: routes.section('settings'), icon: Settings },
    ],
  },
  {
    label: 'Records',
    links: [
      { label: 'Email log', href: routes.section('email-log'), icon: Mail },
      { label: 'Audit logs', href: routes.section('audit-logs'), icon: FileClock },
    ],
  },
];

