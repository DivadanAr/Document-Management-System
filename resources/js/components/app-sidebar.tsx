import { Link, router, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    AlignLeft,
    Bell,
    Folder,
    FolderOpen,
    LayoutGrid,
    LogOut,
    Shield,
    SquareCheck,
    Tag,
    Trash2,
    Users,
} from 'lucide-react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';
import type { SidebarNavItem } from '@/types';

const iconMap: Record<string, LucideIcon> = {
    'layout-grid': LayoutGrid,
    folder: Folder,
    'folder-open': FolderOpen,
    'square-check': SquareCheck,
    users: Users,
    tag: Tag,
    shield: Shield,
    'trash-2': Trash2,
    'align-left': AlignLeft,
    bell: Bell,
};

function isNavItemActive(
    item: SidebarNavItem,
    isCurrentUrl: ReturnType<typeof useCurrentUrl>['isCurrentUrl'],
): boolean {
    if (isCurrentUrl(item.href)) {
        return true;
    }

    if (item.key === 'folders' || item.key === 'folder-access') {
        return (
            isCurrentUrl('/admin/folder-akses') ||
            isCurrentUrl('/admin/struktur-folder') ||
            isCurrentUrl('/admin/hak-akses')
        );
    }

    return false;
}

export function AppSidebar({
    onNavigate,
    className,
}: {
    onNavigate?: () => void;
    className?: string;
}) {
    const { auth, navigation } = usePage().props;
    const { isCurrentUrl } = useCurrentUrl();
    const getInitials = useInitials();
    const cleanup = useMobileNavigation();

    const handleLogout = () => {
        onNavigate?.();
        cleanup();
        router.flushAll();
    };

    return (
        <div
            className={cn(
                'flex h-full flex-col bg-sidebar p-5 text-sidebar-foreground',
                className,
            )}
        >
            <div className="mb-7 flex items-center gap-3 px-1">
                <Link
                    href={
                        navigation.some((item) => item.key === 'dashboard')
                            ? dashboard()
                            : '/dokumen'
                    }
                    onClick={onNavigate}
                    className="flex items-center gap-3"
                >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-[18px] leading-none font-bold text-primary-foreground">
                        F
                    </span>
                    <span className="text-[22px] leading-none font-bold tracking-[-0.02em] text-foreground">
                        Filenta
                    </span>
                </Link>
            </div>

            <nav
                aria-label="Navigasi utama"
                className="flex-1 space-y-1.5 overflow-y-auto"
            >
                {navigation.map((item) => {
                    const Icon = iconMap[item.icon] ?? LayoutGrid;
                    const active = isNavItemActive(item, isCurrentUrl);
                    const badge =
                        typeof item.badge === 'number' && item.badge > 0
                            ? item.badge
                            : null;

                    return (
                        <Link
                            key={item.key}
                            href={item.href}
                            prefetch
                            onClick={onNavigate}
                            className={cn(
                                'flex min-h-[44px] items-center justify-between gap-3 rounded-[12px] px-2.5 py-2 transition-colors',
                                active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-foreground hover:bg-white/60 dark:hover:bg-white/5',
                            )}
                        >
                            <span className="flex min-w-0 items-center gap-3">
                                <span
                                    className={cn(
                                        'flex size-8 shrink-0 items-center justify-center rounded-[9px]',
                                        active
                                            ? 'bg-white/15 text-primary-foreground'
                                            : 'bg-white text-primary dark:bg-card',
                                    )}
                                >
                                    <Icon className="size-[18px]" />
                                </span>
                                <span
                                    className={cn(
                                        'truncate text-[14px] leading-none',
                                        active
                                            ? 'font-semibold'
                                            : 'font-medium',
                                    )}
                                >
                                    {item.title}
                                </span>
                            </span>

                            {badge !== null && (
                                <span
                                    className={cn(
                                        'inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-full px-2 text-[11px] font-bold',
                                        active
                                            ? 'bg-white text-primary'
                                            : 'bg-primary text-primary-foreground',
                                    )}
                                >
                                    {badge}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            <div className="mt-4 border-t border-sidebar-border pt-4">
                <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#D7E6DF] text-[13px] font-bold text-primary dark:bg-primary/20 dark:text-emerald-300">
                            {getInitials(auth.user.name)}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold text-foreground">
                                {auth.user.name}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">
                                {auth.roleLabel ?? 'Staff'}
                            </p>
                        </div>
                    </div>

                    <Link
                        href={logout()}
                        method="post"
                        as="button"
                        onClick={handleLogout}
                        aria-label="Keluar"
                        title="Keluar"
                        data-test="sidebar-logout-button"
                        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-white/70 hover:text-foreground dark:hover:bg-white/10"
                    >
                        <LogOut className="size-[18px]" />
                    </Link>
                </div>
            </div>
        </div>
    );
}
