// Public API of the reporting module (admin): dashboard, reports and the audit log.
export { getAuditLog, getSaleFacts } from './services/reporting.service';
export { summarise } from './types/summary';
export { DashboardView, type AttentionItem } from './components/dashboard-view';
export { ReportsView } from './components/reports-view';
export { AuditLogView } from './components/audit-log-view';
