import { Head, router } from '@inertiajs/react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type {
    AuditLogFilters,
    AuditLogItem,
    AuditLogOption,
} from '@/types';

type AuditLogsPageProps = {
    logs: AuditLogItem[];
    totalCount: number;
    filters: AuditLogFilters;
    actionOptions: string[];
    userOptions: AuditLogOption[];
    entityOptions: AuditLogOption[];
};

const RANGE_OPTIONS: AuditLogOption[] = [
    { value: '7d', label: '7 hari terakhir' },
    { value: '30d', label: '30 hari terakhir' },
    { value: 'all', label: 'Semua waktu' },
];

function getActionBadgeClass(action: string): string {
    const normalized = action.toLowerCase();

    if (
        normalized.includes('reject') ||
        normalized.includes('deactivate') ||
        normalized.includes('delete')
    ) {
        return 'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300';
    }

    if (
        normalized.includes('approve') ||
        normalized.includes('restore') ||
        normalized.includes('activate')
    ) {
        return 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300';
    }

    if (
        normalized.includes('upload') ||
        normalized.includes('create') ||
        normalized.includes('store')
    ) {
        return 'bg-[#E3F2FD] text-[#1565C0] dark:bg-sky-950/60 dark:text-sky-300';
    }

    if (normalized.includes('update') || normalized.includes('role')) {
        return 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300';
    }

    return 'bg-[#EEF2F0] text-[#606C66] dark:bg-muted dark:text-muted-foreground';
}

function formatDetailValue(value: unknown): string {
    if (typeof value === 'string') {
        return `"${value}"`;
    }

    if (value === null || value === undefined) {
        return 'null';
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return String(value);
}

function FilterPillDropdown({
    label,
    value,
    options,
    onChange,
    allLabel,
}: {
    label: string;
    value: string;
    options: AuditLogOption[];
    onChange: (nextValue: string) => void;
    allLabel?: string;
}) {
    const selectedOption = options.find((opt) => opt.value === value);
    const displayText =
        value === 'all' && allLabel ? label : (selectedOption?.label ?? label);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12.5px] font-medium transition-colors hover:bg-sidebar',
                        value !== 'all' && allLabel
                            ? 'border-primary/40 text-foreground'
                            : 'text-foreground',
                    )}
                >
                    <span>{displayText}</span>
                    <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="start"
                className="max-h-64 min-w-44 overflow-y-auto rounded-[10px]"
            >
                {allLabel && (
                    <DropdownMenuItem
                        onClick={() => onChange('all')}
                        className="cursor-pointer justify-between text-[12.5px]"
                    >
                        <span>{allLabel}</span>
                        {value === 'all' && (
                            <Check className="size-3.5 text-primary" />
                        )}
                    </DropdownMenuItem>
                )}
                {options.map((option) => (
                    <DropdownMenuItem
                        key={option.value}
                        onClick={() => onChange(option.value)}
                        className="cursor-pointer justify-between text-[12.5px]"
                    >
                        <span className="truncate">{option.label}</span>
                        {value === option.value && (
                            <Check className="size-3.5 text-primary" />
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function AuditLogsIndex({
    logs,
    totalCount,
    filters,
    actionOptions,
    userOptions,
    entityOptions,
}: AuditLogsPageProps) {
    const [expandedIds, setExpandedIds] = useState<number[]>(() =>
        logs.length > 0 && Object.keys(logs[0].details).length > 0
            ? [logs[0].id]
            : [],
    );

    const applyFilter = (next: Partial<AuditLogFilters>) => {
        router.get(
            '/admin/audit-log',
            {
                action: next.action ?? filters.action,
                user_id: next.user_id ?? filters.user_id,
                entity_type: next.entity_type ?? filters.entity_type,
                range: next.range ?? filters.range,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const toggleExpand = (id: number) => {
        setExpandedIds((prev) =>
            prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...prev, id],
        );
    };

    const mappedActionOptions: AuditLogOption[] = actionOptions.map(
        (action) => ({
            value: action,
            label: action,
        }),
    );

    return (
        <>
            <Head title="Audit Log" />

            <div className="space-y-5">
                <div>
                    <p className="text-[12.5px] font-medium text-muted-foreground">
                        Rekam jejak seluruh aktivitas pengguna
                    </p>
                    <h1 className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                        Audit Log
                    </h1>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <FilterPillDropdown
                            label="Aksi"
                            allLabel="Semua aksi"
                            value={filters.action}
                            options={mappedActionOptions}
                            onChange={(action) => applyFilter({ action })}
                        />

                        <FilterPillDropdown
                            label="Pengguna"
                            allLabel="Semua pengguna"
                            value={filters.user_id}
                            options={userOptions}
                            onChange={(user_id) => applyFilter({ user_id })}
                        />

                        <FilterPillDropdown
                            label="Entitas"
                            allLabel="Semua entitas"
                            value={filters.entity_type}
                            options={entityOptions}
                            onChange={(entity_type) =>
                                applyFilter({ entity_type })
                            }
                        />

                        <FilterPillDropdown
                            label="7 hari terakhir"
                            value={filters.range}
                            options={RANGE_OPTIONS}
                            onChange={(range) => applyFilter({ range })}
                        />
                    </div>

                    <p className="text-[12.5px] font-medium text-muted-foreground tabular-nums">
                        {totalCount.toLocaleString('id-ID')} catatan
                    </p>
                </div>

                {/* Table Card */}
                <div className="overflow-hidden rounded-[14px] border border-border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="border-b border-border bg-[#F0F5F2] text-[12px] font-medium text-muted-foreground dark:bg-muted/60">
                                    <th className="px-5 py-3 font-medium">
                                        Waktu
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Pengguna
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Aksi
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Entitas
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        Alamat IP
                                    </th>
                                    <th className="w-10 px-4 py-3" />
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-border">
                                {logs.length > 0 ? (
                                    logs.map((log) => {
                                        const isExpanded = expandedIds.includes(
                                            log.id,
                                        );
                                        const detailEntries = Object.entries(
                                            log.details ?? {},
                                        );

                                        return (
                                            <Fragment key={log.id}>
                                                <tr
                                                    onClick={() =>
                                                        toggleExpand(log.id)
                                                    }
                                                    role="button"
                                                    tabIndex={0}
                                                    onKeyDown={(e) => {
                                                        if (
                                                            e.key === 'Enter' ||
                                                            e.key === ' '
                                                        ) {
                                                            e.preventDefault();
                                                            toggleExpand(
                                                                log.id,
                                                            );
                                                        }
                                                    }}
                                                    data-test={`audit-row-${log.id}`}
                                                    className="cursor-pointer transition-colors hover:bg-sidebar/40 focus-visible:bg-sidebar/40 focus-visible:outline-none"
                                                >
                                                    <td className="px-5 py-3.5 text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">
                                                        {log.createdAt}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-[13.5px] font-semibold whitespace-nowrap text-foreground">
                                                        {log.userName}
                                                    </td>
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <span
                                                            className={cn(
                                                                'inline-flex items-center rounded-[6px] px-2.5 py-0.5 text-[11.5px] font-semibold',
                                                                getActionBadgeClass(
                                                                    log.action,
                                                                ),
                                                            )}
                                                        >
                                                            {log.action}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-[13px] text-muted-foreground">
                                                        {log.entityLabel}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">
                                                        {log.ipAddress}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right text-muted-foreground">
                                                        {isExpanded ? (
                                                            <ChevronDown className="inline-block size-4" />
                                                        ) : (
                                                            <ChevronRight className="inline-block size-4" />
                                                        )}
                                                    </td>
                                                </tr>

                                                {isExpanded && (
                                                    <tr className="border-t-0 bg-card hover:bg-card">
                                                        <td
                                                            colSpan={6}
                                                            className="px-4 pt-0 pb-3.5 sm:px-5"
                                                        >
                                                            <div className="rounded-[10px] bg-[#F2F6F4] px-4 py-3 font-mono text-[12px] leading-relaxed text-foreground dark:bg-muted/50">
                                                                {detailEntries.length >
                                                                0 ? (
                                                                    detailEntries.map(
                                                                        ([
                                                                            key,
                                                                            val,
                                                                        ]) => (
                                                                            <div
                                                                                key={
                                                                                    key
                                                                                }
                                                                                className="break-all"
                                                                            >
                                                                                <span className="text-muted-foreground">
                                                                                    {
                                                                                        key
                                                                                    }
                                                                                    :{' '}
                                                                                </span>
                                                                                <span>
                                                                                    {formatDetailValue(
                                                                                        val,
                                                                                    )}
                                                                                </span>
                                                                            </div>
                                                                        ),
                                                                    )
                                                                ) : (
                                                                    <span className="text-muted-foreground">
                                                                        Tidak
                                                                        ada
                                                                        detail
                                                                        tambahan.
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </Fragment>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-sm text-muted-foreground"
                                        >
                                            Tidak ada catatan aktivitas yang
                                            sesuai dengan filter.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}
