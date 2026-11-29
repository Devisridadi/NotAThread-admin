// Public API of the identity module (admin): customers, admin sign-in and the admin account.
export { getCustomer, getCustomers, type AdminCustomer } from './services/identity.service';
export { CustomerList, type CustomerStats } from './components/customer-list';
export { CustomerDetail } from './components/customer-detail';
export { AdminLoginForm } from './components/admin-login-form';
export { AdminAccount } from './components/admin-account';
