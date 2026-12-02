// Public API of the reporting module (admin): dashboard, reports and the audit log.
export { getAttention, getAuditLog, getCustomerTotals, getReportSummary } from './services/reporting.service';
export { DashboardView, type AttentionItem } from './components/dashboard-view';
export { ReportsView } from './components/reports-view';
export { AuditLogView } from './components/audit-log-view';
