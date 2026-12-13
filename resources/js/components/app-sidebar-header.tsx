import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    LogOut,
    Menu,
    Search,
    Settings,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useInitials } from '@/hooks/use-initials';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { logout } from '@/routes';
import { edit as editProfile } from '@/routes/profile';

export function AppSidebarHeader({
    onOpenMobileNav,
}: {
    onOpenMobileNav: () => void;
}) {
    const { auth, unreadNotificationsCount } = usePage().props;
    const getInitials = useInitials();
    const cleanup = useMobileNavigation();

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    return (
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 lg:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                    type="button"
                    onClick={onOpenMobileNav}
                    aria-label="Buka menu"
                    data-test="mobile-menu-trigger"
                    className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[7px] border border-border bg-background text-foreground transition-colors hover:bg-sidebar lg:hidden"
                >
                    <Menu className="size-5" />
                </button>

                <div className="relative min-w-0 flex-1 sm:max-w-[360px]">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        aria-label="Cari dokumen"
                        placeholder="Cari dokumen apa pun?"
                        className="h-10 w-full rounded-[7px] border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                    />
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <Link
                    href="/notifikasi"
                    aria-label="Notifikasi"
                    data-test="topbar-notifications-link"
                    className="relative inline-flex size-11 items-center justify-center rounded-[7px] border border-border bg-background text-foreground transition-colors hover:bg-sidebar"
                >
                    <Bell className="size-[18px]" />
                    {unreadNotificationsCount > 0 && (
                        <span
                            data-test="topbar-unread-badge"
                            className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground"
                        >
                            {unreadNotificationsCount}
                        </span>
                    )}
                </Link>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            data-test="topbar-user-menu"
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[7px] border border-border bg-background px-2.5 py-1.5 text-left transition-colors hover:bg-sidebar"
                        >
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#D7E6DF] text-xs font-bold text-primary dark:bg-primary/20 dark:text-emerald-300">
                                {getInitials(auth.user.name)}
                            </span>
                            <span className="hidden max-w-[140px] truncate text-sm font-semibold text-foreground sm:inline">
                                {auth.user.name}
                            </span>
                            <ChevronDown className="hidden size-4 text-muted-foreground sm:inline" />
                        </button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent
                        align="end"
                        className="w-56 rounded-[10px] border border-border shadow-none"
                    >
                        <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-0.5">
                                <p className="truncate text-sm font-semibold text-foreground">
                                    {auth.user.name}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {auth.user.email}
                                </p>
                                <p className="text-[11px] font-medium text-primary">
                                    {auth.roleLabel ?? 'Staff'}
                                </p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link
                                href={editProfile()}
                                className="flex w-full cursor-pointer items-center gap-2"
                            >
                                <Settings className="size-4" />
                                <span>Pengaturan</span>
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link
                                href={logout()}
                                method="post"
                                as="button"
                                onClick={handleLogout}
                                data-test="topbar-logout-button"
                                className="flex w-full cursor-pointer items-center gap-2 text-destructive focus:text-destructive"
                            >
                                <LogOut className="size-4" />
                                <span>Keluar</span>
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
