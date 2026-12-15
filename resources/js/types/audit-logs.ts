export type AuditLogItem = {
    id: number;
    createdAt: string;
    userName: string;
    action: string;
    entityLabel: string;
    ipAddress: string;
    details: Record<string, unknown>;
};

export type AuditLogOption = {
    value: string;
    label: string;
};

export type AuditLogFilters = {
    action: string;
    user_id: string;
    entity_type: string;
    range: string;
};
