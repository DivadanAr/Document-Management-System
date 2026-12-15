import { Link } from '@inertiajs/react';
import { Clock, Trash2, Users } from 'lucide-react';
import { useInitials } from '@/hooks/use-initials';
import type { AdminDashboardData } from '@/types';

function getGreeting(): string {
    const hour = new Date().getHours();

    if (hour >= 4 && hour < 11) {
        return 'Selamat pagi';
    }

    if (hour >= 11 && hour < 15) {
        return 'Selamat siang';
    }

    if (hour >= 15 && hour < 18) {
        return 'Selamat sore';
    }

    return 'Selamat malam';
}

function getFirstName(fullName: string): string {
    const trimmed = fullName.trim();

    if (!trimmed) {
        return 'Admin';
    }

    return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function AdminDashboard({
    userName,
    data,
}: {
    userName: string;
    data: AdminDashboardData;
}) {
    const getInitials = useInitials();
    const { stats, attention, recentActivities } = data;
    const greeting = getGreeting();
    const firstName = getFirstName(userName);

    const attentionItems = [
        {
            key: 'stale-reviews',
            href: '/dokumen',
            icon: Clock,
            title: `${attention.stalePendingReviewCount} dokumen menunggu review lebih dari 3 hari`,
            subtitle: 'Ingatkan Manajer terkait',
        },
        {
            key: 'never-logged-in',
            href: '/admin/pengguna',
            icon: Users,
            title: `${attention.neverLoggedInUsersCount} akun belum pernah masuk`,
            subtitle: 'Kirim ulang akses atau nonaktifkan',
        },
        {
            key: 'trash-documents',
            href: '/admin/trash',
            icon: Trash2,
            title: `${attention.trashCount} dokumen di Trash`,
            subtitle: 'Pulihkan atau hapus permanen',
        },
    ];

    return (
        <div className="space-y-6">
            <section
                aria-label="Ringkasan admin"
                className="rounded-[14px] border border-border bg-card p-5 sm:p-6"
            >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4 sm:items-center sm:gap-5">
                        <div className="flex size-16 shrink-0 items-center justify-center rounded-[14px] bg-primary text-primary-foreground">
                            <Users className="size-7" strokeWidth={1.9} />
                        </div>

                        <div className="min-w-0">
                            <p className="text-[13px] font-medium text-muted-foreground">
                                {greeting}, {firstName}
                            </p>
                            <h1 className="mt-0.5 text-[22px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[24px]">
                                {stats.activeUsersCount} pengguna aktif
                            </h1>

                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-[7px] bg-[#EEF2F0] px-2.5 py-1 text-[12px] font-semibold text-[#606C66] dark:bg-muted dark:text-muted-foreground">
                                    {stats.inactiveUsersCount} nonaktif
                                </span>
                                <span className="inline-flex items-center rounded-[7px] bg-[#FEF3D6] px-2.5 py-1 text-[12px] font-semibold text-[#A8650A] dark:bg-amber-950/50 dark:text-amber-300">
                                    {stats.pendingReviewCount} Pending Review
                                </span>
                                <span className="inline-flex items-center rounded-[7px] bg-[#FDE8E8] px-2.5 py-1 text-[12px] font-semibold text-[#D8443F] dark:bg-rose-950/50 dark:text-rose-300">
                                    {stats.trashCount} di Trash
                                </span>
                            </div>
                        </div>
                    </div>

                    <Link
                        href="/admin/pengguna"
                        data-test="admin-add-user-button"
                        className="inline-flex h-10 shrink-0 items-center justify-center rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Tambah Pengguna
                    </Link>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
                <section aria-labelledby="recent-activities-heading">
                    <div className="mb-3.5 flex items-center justify-between gap-3">
                        <h2
                            id="recent-activities-heading"
                            className="text-[16px] font-bold tracking-[-0.01em] text-foreground"
                        >
                            Aktivitas terbaru
                        </h2>
                        <Link
                            href="/admin/audit-log"
                            className="text-[13px] font-semibold text-primary hover:underline"
                        >
                            Buka Audit Log
                        </Link>
                    </div>

                    <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                        {recentActivities.length > 0 ? (
                            recentActivities.map((activity) => (
                                <div
                                    key={activity.id}
                                    className="flex items-start gap-3.5 px-4 py-3.5 sm:px-5"
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#DCEAE3] text-[12px] font-bold text-primary dark:bg-primary/20 dark:text-emerald-300">
                                        {getInitials(activity.actorName)}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <p className="text-[13.5px] leading-snug font-medium text-foreground">
                                            {activity.description}
                                        </p>
                                        <p className="mt-1 text-[12px] text-muted-foreground">
                                            {activity.timestamp}
                                            {activity.ipAddress
                                                ? ` · ${activity.ipAddress}`
                                                : ''}
                                        </p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                                Belum ada aktivitas tercatat.
                            </div>
                        )}
                    </div>
                </section>

                <section aria-labelledby="attention-heading">
                    <div className="mb-3.5 flex items-center">
                        <h2
                            id="attention-heading"
                            className="text-[16px] font-bold tracking-[-0.01em] text-foreground"
                        >
                            Perlu perhatian
                        </h2>
                    </div>

                    <div className="space-y-3">
                        {attentionItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.key}
                                    href={item.href}
                                    className="flex items-start gap-3.5 rounded-[14px] border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-sidebar/40"
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-sidebar text-primary">
                                        <Icon className="size-[18px]" />
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <p className="text-[13.5px] leading-snug font-semibold text-foreground">
                                            {item.title}
                                        </p>
                                        <p className="mt-1 text-[12px] text-muted-foreground">
                                            {item.subtitle}
                                        </p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
}
