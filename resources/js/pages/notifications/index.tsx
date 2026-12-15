import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckSquare,
    Clock,
    FileText,
    Shield,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { NotificationItem } from '@/types';

type NotificationsPageProps = {
    notifications: NotificationItem[];
};

type NotificationFilter = 'all' | 'unread' | 'review' | 'access';

function NotificationIcon({ item }: { item: NotificationItem }) {
    const combined = `${item.type} ${item.title}`.toLowerCase();

    if (
        combined.includes('revisi') ||
        combined.includes('reject') ||
        combined.includes('ditolak')
    ) {
        return (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300">
                <AlertTriangle className="size-4.5" />
            </span>
        );
    }

    if (
        combined.includes('approv') ||
        combined.includes('disetujui') ||
        combined.includes('setuju')
    ) {
        return (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckSquare className="size-4.5" />
            </span>
        );
    }

    if (
        combined.includes('pending') ||
        combined.includes('menunggu') ||
        combined.includes('wait')
    ) {
        return (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300">
                <Clock className="size-4.5" />
            </span>
        );
    }

    if (item.category === 'access') {
        return (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E3F2FD] text-[#1565C0] dark:bg-sky-950/60 dark:text-sky-300">
                <Shield className="size-4.5" />
            </span>
        );
    }

    return (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E3F2FD] text-[#1565C0] dark:bg-sky-950/60 dark:text-sky-300">
            <FileText className="size-4.5" />
        </span>
    );
}

export default function NotificationsIndex({
    notifications,
}: NotificationsPageProps) {
    const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
    const [markingAll, setMarkingAll] = useState(false);

    const unreadCount = useMemo(
        () => notifications.filter((item) => !item.isRead).length,
        [notifications],
    );

    const filteredNotifications = useMemo(() => {
        if (activeFilter === 'unread') {
            return notifications.filter((item) => !item.isRead);
        }

        if (activeFilter === 'review') {
            return notifications.filter((item) => item.category === 'review');
        }

        if (activeFilter === 'access') {
            return notifications.filter((item) => item.category === 'access');
        }

        return notifications;
    }, [notifications, activeFilter]);

    const handleMarkAsRead = (item: NotificationItem) => {
        if (item.isRead) {
            return;
        }

        router.patch(
            `/notifikasi/${item.id}/baca`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleMarkAllAsRead = () => {
        if (unreadCount === 0 || markingAll) {
            return;
        }

        setMarkingAll(true);

        router.post(
            '/notifikasi/baca-semua',
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Semua notifikasi ditandai sudah dibaca.');
                },
                onFinish: () => setMarkingAll(false),
            },
        );
    };

    const filterPills: { key: NotificationFilter; label: string }[] = [
        { key: 'all', label: 'Semua' },
        { key: 'unread', label: `Belum dibaca (${unreadCount})` },
        { key: 'review', label: 'Review' },
        { key: 'access', label: 'Akses' },
    ];

    return (
        <>
            <Head title="Notifikasi" />

            <div className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-[12.5px] font-medium text-muted-foreground">
                            Pemberitahuan untuk Anda
                        </p>
                        <h1 className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                            Notifikasi
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        disabled={unreadCount === 0 || markingAll}
                        data-test="mark-all-read-button"
                        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {markingAll ? 'Menyimpan...' : 'Tandai semua dibaca'}
                    </button>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-2">
                    {filterPills.map((pill) => {
                        const isActive = activeFilter === pill.key;

                        return (
                            <button
                                key={pill.key}
                                type="button"
                                onClick={() => setActiveFilter(pill.key)}
                                aria-pressed={isActive}
                                className={cn(
                                    'inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-[12.5px] font-semibold transition-colors',
                                    isActive
                                        ? 'bg-primary text-primary-foreground'
                                        : 'border border-border bg-card text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {pill.label}
                            </button>
                        );
                    })}
                </div>

                {/* Notifications List */}
                <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                    {filteredNotifications.length > 0 ? (
                        filteredNotifications.map((item) => (
                            <div
                                key={item.id}
                                onClick={() => handleMarkAsRead(item)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleMarkAsRead(item);
                                    }
                                }}
                                data-test={`notification-row-${item.id}`}
                                className={cn(
                                    'flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors sm:px-5',
                                    !item.isRead
                                        ? 'bg-[#F2F7F4] hover:bg-[#EAF3EE] dark:bg-primary/10 dark:hover:bg-primary/15'
                                        : 'bg-card hover:bg-sidebar/40',
                                )}
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                    <NotificationIcon item={item} />

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[14px] font-semibold text-foreground">
                                            {item.title}
                                        </p>
                                        <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                            {item.message}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-3">
                                    <span className="text-[12.5px] whitespace-nowrap text-muted-foreground">
                                        {item.timeLabel}
                                    </span>

                                    {!item.isRead && (
                                        <span
                                            aria-label="Belum dibaca"
                                            className="size-2 shrink-0 rounded-full bg-primary"
                                        />
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                            {activeFilter === 'unread'
                                ? 'Semua notifikasi sudah dibaca.'
                                : 'Belum ada notifikasi pada kategori ini.'}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
