export interface GovernanceAuditEntry {
  id: string;
  module: string;
  status: 'SUCCESS' | 'PENDING_ADMIN_APPROVAL' | 'BLOCKED' | 'NEED_DATA';
  summary: string;
  reason: string;
  actor: string;
  createdAt: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __GOVERNANCE_AUDIT_LOGS__: GovernanceAuditEntry[] | undefined;
}

export function appendAuditLog(entry: Omit<GovernanceAuditEntry, 'id' | 'createdAt'>): GovernanceAuditEntry {
  if (!globalThis.__GOVERNANCE_AUDIT_LOGS__) {
    globalThis.__GOVERNANCE_AUDIT_LOGS__ = [];
  }
  const fullEntry: GovernanceAuditEntry = {
    ...entry,
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };
  globalThis.__GOVERNANCE_AUDIT_LOGS__.unshift(fullEntry);
  if (globalThis.__GOVERNANCE_AUDIT_LOGS__.length > 100) {
    globalThis.__GOVERNANCE_AUDIT_LOGS__.pop();
  }
  return fullEntry;
}
