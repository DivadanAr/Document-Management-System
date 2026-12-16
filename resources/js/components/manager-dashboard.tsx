import { Link } from '@inertiajs/react';
import {
    Bell,
    ChevronRight,
    Clock,
    FileText,
    Folder,
    SquareCheck,
} from 'lucide-react';
import type { ManagerDashboardData } from '@/types';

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
        return 'Manajer';
    }

    return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function ManagerDashboard({
    userName,
    data,
}: {
    userName: string;
    data: ManagerDashboardData;
}) {
    const { stats, attention, pendingDocuments } = data;
    const greeting = getGreeting();
    const firstName = getFirstName(userName);

    const attentionItems = [
        {
            key: 'stale-reviews',
            href: '/antrian-review',
            icon: Clock,
            title: `${attention.stalePendingReviewCount} dokumen menunggu review lebih dari 3 hari`,
            subtitle: 'Segera tinjau dan berikan keputusan',
        },
        {
            key: 'accessible-folders',
            href: '/folder',
            icon: Folder,
            title: `${attention.accessibleFoldersCount} folder dalam akses Anda`,
            subtitle: 'Jelajahi struktur folder & dokumen',
        },
        {
            key: 'unread-notifications',
            href: '/notifikasi',
            icon: Bell,
            title: `${attention.unreadNotificationsCount} notifikasi belum dibaca`,
            subtitle: 'Lihat pembaruan dokumen terbaru',
        },
    ];

    return (
        <div className="space-y-6">
            <section
                aria-label="Ringkasan manajer"
                className="rounded-[14px] border border-border bg-card p-5 sm:p-6"
            >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4 sm:items-center sm:gap-5">
                        <div className="flex size-16 shrink-0 items-center justify-center rounded-[14px] bg-primary text-primary-foreground">
                            <SquareCheck className="size-7" strokeWidth={1.9} />
                        </div>

                        <div className="min-w-0">
                            <p className="text-[13px] font-medium text-muted-foreground">
                                {greeting}, {firstName}
                            </p>
                            <h1 className="mt-0.5 text-[22px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[24px]">
                                {stats.pendingReviewCount} dokumen menunggu
                                review
                            </h1>

                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-[7px] bg-[#E4F3EC] px-2.5 py-1 text-[12px] font-semibold text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300">
                                    {stats.approvedCount} Disetujui
                                </span>
                                <span className="inline-flex items-center rounded-[7px] bg-[#FDE8E8] px-2.5 py-1 text-[12px] font-semibold text-[#D8443F] dark:bg-rose-950/50 dark:text-rose-300">
                                    {stats.rejectedCount} Ditolak
                                </span>
                                <span className="inline-flex items-center rounded-[7px] bg-[#FEF3D6] px-2.5 py-1 text-[12px] font-semibold text-[#A8650A] dark:bg-amber-950/50 dark:text-amber-300">
                                    {stats.stalePendingReviewCount} &gt; 3 hari
                                </span>
                            </div>
                        </div>
                    </div>

                    <Link
                        href="/antrian-review"
                        data-test="manager-open-review-queue-button"
                        className="inline-flex h-10 shrink-0 items-center justify-center rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Buka Antrian Review
                    </Link>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
                <section aria-labelledby="pending-review-heading">
                    <div className="mb-3.5 flex items-center justify-between gap-3">
                        <h2
                            id="pending-review-heading"
                            className="text-[16px] font-bold tracking-[-0.01em] text-foreground"
                        >
                            Dokumen perlu direview
                        </h2>
                        <Link
                            href="/antrian-review"
                            className="text-[13px] font-semibold text-primary hover:underline"
                        >
                            Lihat semua
                        </Link>
                    </div>

                    <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                        {pendingDocuments.length > 0 ? (
                            pendingDocuments.map((doc) => (
                                <div
                                    key={doc.id}
                                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-sidebar/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                                >
                                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300">
                                            <FileText className="size-4.5" />
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/antrian-review/${doc.id}`}
                                                    className="truncate text-[14px] font-semibold text-foreground hover:text-primary hover:underline"
                                                >
                                                    {doc.title}
                                                </Link>
                                                <span className="text-[12px] text-muted-foreground">
                                                    {doc.version}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                                                {doc.submitterName} ·{' '}
                                                {doc.folderPath}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                                        <div className="flex flex-col items-start sm:items-end">
                                            <span className="text-[11.5px] text-muted-foreground">
                                                Diajukan {doc.submittedAtLabel}
                                            </span>
                                            {doc.isOverdue && (
                                                <span className="mt-1 inline-flex items-center rounded-[6px] bg-[#FDE8E8] px-2 py-0.5 text-[10.5px] font-semibold text-[#C83232] dark:bg-red-950/50 dark:text-red-300">
                                                    Lebih dari 3 hari
                                                </span>
                                            )}
                                        </div>

                                        <Link
                                            href={`/antrian-review/${doc.id}`}
                                            className="inline-flex h-8.5 shrink-0 items-center justify-center rounded-[8px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                        >
                                            Review
                                        </Link>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                                Tidak ada dokumen yang menunggu review Anda.
                            </div>
                        )}
                    </div>
                </section>

                <section aria-labelledby="manager-attention-heading">
                    <div className="mb-3.5 flex items-center">
                        <h2
                            id="manager-attention-heading"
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
                                    className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-sidebar/40"
                                >
                                    <div className="flex min-w-0 items-center gap-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E4F3EC] text-primary dark:bg-primary/20 dark:text-emerald-300">
                                            <Icon className="size-4.5" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-[13.5px] leading-snug font-semibold text-foreground">
                                                {item.title}
                                            </p>
                                            <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                                                {item.subtitle}
                                            </p>
                                        </div>
                                    </div>

                                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                                </Link>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
}
