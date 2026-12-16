import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    FileText,
    Folder,
    FolderTree,
    Loader2,
    LogOut,
    Menu,
    ScanText,
    Search,
    Settings,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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

type FolderSearchResult = {
    id: number;
    name: string;
    isSubfolder: boolean;
    path: string;
    href: string;
};

type DocumentSearchResult = {
    id: number;
    documentNumber: string;
    title: string;
    status: string;
    version: string;
    folderPath: string;
    matchType: string;
    ocrSnippet: string | null;
    href: string;
};

type GlobalSearchResponse = {
    query: string;
    folders: FolderSearchResult[];
    documents: DocumentSearchResult[];
};

const statusLabelMap: Record<string, string> = {
    draft: 'Draft',
    pending_review: 'Menunggu Review',
    approved: 'Disetujui',
    rejected: 'Ditolak',
};

function HighlightedText({ text, query }: { text: string; query: string }) {
    const trimmed = query.trim();
    if (!trimmed) {
        return <>{text}</>;
    }

    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);

    return (
        <>
            {parts.map((part, index) =>
                part.toLowerCase() === trimmed.toLowerCase() ? (
                    <mark
                        key={index}
                        className="rounded-xs bg-primary/15 px-0.5 font-semibold text-primary dark:bg-emerald-500/20 dark:text-emerald-300"
                    >
                        {part}
                    </mark>
                ) : (
                    <span key={index}>{part}</span>
                ),
            )}
        </>
    );
}

export function AppSidebarHeader({
    onOpenMobileNav,
}: {
    onOpenMobileNav: () => void;
}) {
    const { auth, unreadNotificationsCount } = usePage().props;
    const getInitials = useInitials();
    const cleanup = useMobileNavigation();

    const [query, setQuery] = useState('');
    const [results, setResults] = useState<GlobalSearchResponse | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    const searchContainerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                searchInputRef.current?.focus();
                if (query.trim().length > 0) {
                    setIsOpen(true);
                }
            } else if (event.key === 'Escape') {
                setIsOpen(false);
                searchInputRef.current?.blur();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [query]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed === '') {
            setResults(null);
            setIsLoading(false);
            setIsOpen(false);
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);
        setIsOpen(true);

        const timer = window.setTimeout(async () => {
            try {
                const response = await fetch(
                    `/cari?q=${encodeURIComponent(trimmed)}`,
                    {
                        headers: {
                            Accept: 'application/json',
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                        signal: controller.signal,
                    },
                );

                if (!response.ok) {
                    throw new Error('Gagal memuat hasil pencarian');
                }

                const data: GlobalSearchResponse = await response.json();
                setResults(data);
            } catch (error) {
                if ((error as Error).name !== 'AbortError') {
                    setResults({ query: trimmed, folders: [], documents: [] });
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }, 220);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const handleSelectResult = (href: string) => {
        setIsOpen(false);
        router.visit(href);
    };

    const handleClear = () => {
        setQuery('');
        setResults(null);
        setIsOpen(false);
        searchInputRef.current?.focus();
    };

    const hasFolders = (results?.folders.length ?? 0) > 0;
    const hasDocuments = (results?.documents.length ?? 0) > 0;
    const hasAnyResult = hasFolders || hasDocuments;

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

                <div
                    ref={searchContainerRef}
                    className="relative min-w-0 flex-1 sm:max-w-[420px]"
                >
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        ref={searchInputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onFocus={() => {
                            if (query.trim().length > 0) {
                                setIsOpen(true);
                            }
                        }}
                        aria-label="Cari dokumen, folder, atau isi OCR"
                        placeholder="Cari dokumen, folder, atau isi OCR..."
                        className="h-10 w-full rounded-[7px] border border-border bg-background pr-16 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                    />

                    <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
                        {isLoading && (
                            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                        )}
                        {query.length > 0 ? (
                            <button
                                type="button"
                                onClick={handleClear}
                                aria-label="Hapus pencarian"
                                className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                                <X className="size-3.5" />
                            </button>
                        ) : (
                            <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground sm:inline-block">
                                Ctrl K
                            </kbd>
                        )}
                    </div>

                    {isOpen && query.trim().length > 0 && (
                        <div className="absolute top-full left-0 z-50 mt-2 max-h-[75vh] w-full min-w-[300px] overflow-y-auto rounded-[10px] border border-border bg-popover p-2 shadow-lg sm:w-[480px]">
                            {isLoading && !results ? (
                                <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                                    <Loader2 className="size-4 animate-spin" />
                                    <span>
                                        Mencari dokumen, folder &amp; teks
                                        OCR...
                                    </span>
                                </div>
                            ) : !hasAnyResult ? (
                                <div className="py-8 text-center">
                                    <p className="text-sm font-semibold text-foreground">
                                        Tidak ada hasil ditemukan
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Coba kata kunci lain untuk judul
                                        dokumen, folder, subfolder, atau isi
                                        OCR.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {hasFolders && (
                                        <div>
                                            <p className="px-2.5 py-1 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                                Folder &amp; Subfolder
                                            </p>
                                            <div className="mt-0.5 space-y-0.5">
                                                {results?.folders.map(
                                                    (folder) => (
                                                        <button
                                                            key={folder.id}
                                                            type="button"
                                                            onClick={() =>
                                                                handleSelectResult(
                                                                    folder.href,
                                                                )
                                                            }
                                                            className="flex w-full cursor-pointer items-center gap-3 rounded-[7px] px-2.5 py-2 text-left transition-colors hover:bg-accent"
                                                        >
                                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary dark:text-emerald-400">
                                                                {folder.isSubfolder ? (
                                                                    <FolderTree className="size-4" />
                                                                ) : (
                                                                    <Folder className="size-4" />
                                                                )}
                                                            </span>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="truncate text-sm font-semibold text-foreground">
                                                                        <HighlightedText
                                                                            text={
                                                                                folder.name
                                                                            }
                                                                            query={
                                                                                query
                                                                            }
                                                                        />
                                                                    </span>
                                                                    <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                                                        {folder.isSubfolder
                                                                            ? 'Subfolder'
                                                                            : 'Folder'}
                                                                    </span>
                                                                </div>
                                                                <p className="truncate text-xs text-muted-foreground">
                                                                    {
                                                                        folder.path
                                                                    }
                                                                </p>
                                                            </div>
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {hasDocuments && (
                                        <div>
                                            <p className="px-2.5 py-1 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                                Dokumen &amp; Isi OCR
                                            </p>
                                            <div className="mt-0.5 space-y-1">
                                                {results?.documents.map(
                                                    (doc) => (
                                                        <button
                                                            key={doc.id}
                                                            type="button"
                                                            onClick={() =>
                                                                handleSelectResult(
                                                                    doc.href,
                                                                )
                                                            }
                                                            className="flex w-full cursor-pointer items-start gap-3 rounded-[7px] px-2.5 py-2 text-left transition-colors hover:bg-accent"
                                                        >
                                                            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary dark:text-emerald-400">
                                                                <FileText className="size-4" />
                                                            </span>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="truncate text-sm font-semibold text-foreground">
                                                                        <HighlightedText
                                                                            text={
                                                                                doc.title
                                                                            }
                                                                            query={
                                                                                query
                                                                            }
                                                                        />
                                                                    </span>
                                                                    <span className="shrink-0 rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                                                        {
                                                                            doc.version
                                                                        }
                                                                    </span>
                                                                </div>
                                                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                                                                    <span>
                                                                        <HighlightedText
                                                                            text={
                                                                                doc.documentNumber
                                                                            }
                                                                            query={
                                                                                query
                                                                            }
                                                                        />
                                                                    </span>
                                                                    <span>
                                                                        •
                                                                    </span>
                                                                    <span className="truncate">
                                                                        {
                                                                            doc.folderPath
                                                                        }
                                                                    </span>
                                                                    <span>
                                                                        •
                                                                    </span>
                                                                    <span>
                                                                        {statusLabelMap[
                                                                            doc
                                                                                .status
                                                                        ] ??
                                                                            doc.status}
                                                                    </span>
                                                                </div>

                                                                {doc.ocrSnippet && (
                                                                    <div className="mt-1.5 flex items-start gap-1.5 rounded-md border border-border/80 bg-muted/60 px-2 py-1.5 text-[11px] leading-relaxed text-muted-foreground">
                                                                        <ScanText className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-emerald-400" />
                                                                        <span className="line-clamp-2">
                                                                            <HighlightedText
                                                                                text={
                                                                                    doc.ocrSnippet
                                                                                }
                                                                                query={
                                                                                    query
                                                                                }
                                                                            />
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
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
