import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ChevronRight,
    Download,
    FileText,
    Folder as FolderIcon,
    FolderPlus,
    Info,
    LayoutGrid,
    LayoutList,
    MoreHorizontal,
    ScanText,
    Search,
    Send,
    Trash2,
    Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { DocumentItem, FolderBreadcrumb, FolderItem } from '@/types';

type FoldersPageProps = {
    currentFolder: FolderItem | null;
    breadcrumbs: FolderBreadcrumb[];
    folders: FolderItem[];
    documents: DocumentItem[];
    canUpload: boolean;
    canCreateSubfolder: boolean;
};

function SubfolderFormModal({
    open,
    onOpenChange,
    parentFolder,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    parentFolder: FolderItem | null;
}) {
    const form = useForm({
        name: '',
        parent_id: parentFolder?.id ?? null,
    });

    useEffect(() => {
        if (open) {
            form.setData({
                name: '',
                parent_id: parentFolder?.id ?? null,
            });
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, parentFolder?.id]);

    if (!parentFolder) {
        return null;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post('/folder', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    `Subfolder "${form.data.name}" berhasil ditambahkan.`,
                );
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-0 overflow-hidden rounded-[16px] p-6 sm:max-w-[420px]">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-[18px] font-bold tracking-[-0.01em] text-foreground">
                        Tambah subfolder
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Buat subfolder baru di dalam folder aktif.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                    <div className="rounded-[10px] border border-border bg-sidebar/60 px-3.5 py-2.5">
                        <p className="text-[11.5px] font-medium text-muted-foreground">
                            Lokasi induk
                        </p>
                        <p className="mt-0.5 truncate text-[13px] font-semibold text-foreground">
                            {parentFolder.path}
                        </p>
                    </div>

                    <div>
                        <Label
                            htmlFor="subfolder-name"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Nama subfolder
                        </Label>
                        <Input
                            id="subfolder-name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder="Mis. Onboarding"
                            autoFocus
                            required
                            className="mt-2 h-11 rounded-[10px] text-[13.5px]"
                        />
                        {form.errors.name && (
                            <p className="mt-1.5 text-xs text-destructive">
                                {form.errors.name}
                            </p>
                        )}
                    </div>

                    <div className="pt-1">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                        >
                            {form.processing
                                ? 'Menyimpan...'
                                : 'Simpan subfolder'}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function getDocumentStatusBadge(status: DocumentItem['status']): {
    label: string;
    className: string;
} {
    switch (status) {
        case 'pending_review':
            return {
                label: 'Pending Review',
                className:
                    'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300',
            };
        case 'approved':
            return {
                label: 'Approved',
                className:
                    'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300',
            };
        case 'rejected':
            return {
                label: 'Rejected',
                className:
                    'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300',
            };
        default:
            return {
                label: 'Draft',
                className:
                    'bg-[#EEF2F0] text-[#606C66] dark:bg-muted dark:text-muted-foreground',
            };
    }
}

export default function FoldersIndex({
    currentFolder,
    breadcrumbs,
    folders,
    documents,
    canUpload,
    canCreateSubfolder,
}: FoldersPageProps) {
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
    const [searchQuery, setSearchQuery] = useState('');
    const [subfolderModalOpen, setSubfolderModalOpen] = useState(false);

    const filteredFolders = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) {
            return folders;
        }

        return folders.filter((folder) =>
            folder.name.toLowerCase().includes(query),
        );
    }, [folders, searchQuery]);

    const filteredDocuments = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) {
            return documents;
        }

        return documents.filter(
            (doc) =>
                doc.title.toLowerCase().includes(query) ||
                doc.documentNumber.toLowerCase().includes(query) ||
                doc.ownerName.toLowerCase().includes(query) ||
                doc.tags.some((tag) => tag.name.toLowerCase().includes(query)),
        );
    }, [documents, searchQuery]);

    const openFolder = (folderId: number) => {
        setSearchQuery('');
        router.visit(`/folder/${folderId}`);
    };

    const openDocument = (doc: DocumentItem) => {
        router.visit(`/dokumen/${doc.id}`);
    };

    const handleSubmitReview = (doc: DocumentItem) => {
        router.post(
            `/dokumen/${doc.id}/ajukan-review`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `"${doc.title}" diajukan untuk review manajer.`,
                    );
                },
            },
        );
    };

    const [pendingDeleteDoc, setPendingDeleteDoc] =
        useState<DocumentItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDeleteDocument = (doc: DocumentItem) => {
        setPendingDeleteDoc(doc);
    };

    const confirmDeleteDocument = () => {
        if (!pendingDeleteDoc) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/dokumen/${pendingDeleteDoc.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    `"${pendingDeleteDoc.title}" dipindahkan ke Trash.`,
                );
            },
            onFinish: () => {
                setIsDeleting(false);
                setPendingDeleteDoc(null);
            },
        });
    };

    const backUrl =
        breadcrumbs.length > 1
            ? `/folder/${breadcrumbs[breadcrumbs.length - 2].id}`
            : '/folder';

    return (
        <>
            <Head title={currentFolder ? currentFolder.name : 'Folder'} />

            <div className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        {currentFolder ? (
                            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground">
                                <Link
                                    href="/folder"
                                    className="transition-colors hover:text-foreground"
                                >
                                    Folder
                                </Link>
                                {breadcrumbs.map((crumb, index) => {
                                    const isLast =
                                        index === breadcrumbs.length - 1;

                                    return (
                                        <span
                                            key={crumb.id}
                                            className="inline-flex items-center gap-1.5"
                                        >
                                            <ChevronRight className="size-3.5" />
                                            {isLast ? (
                                                <span className="font-semibold text-foreground">
                                                    {crumb.name}
                                                </span>
                                            ) : (
                                                <Link
                                                    href={`/folder/${crumb.id}`}
                                                    className="transition-colors hover:text-foreground"
                                                >
                                                    {crumb.name}
                                                </Link>
                                            )}
                                        </span>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-[12.5px] font-medium text-muted-foreground">
                                Penyimpanan
                            </p>
                        )}

                        <div className="mt-0.5 flex items-center gap-2.5">
                            {currentFolder && (
                                <Link
                                    href={backUrl}
                                    aria-label="Kembali ke folder sebelumnya"
                                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-border bg-card text-muted-foreground transition-colors hover:bg-sidebar hover:text-foreground"
                                >
                                    <ArrowLeft className="size-4" />
                                </Link>
                            )}
                            <h1 className="truncate text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                                {currentFolder
                                    ? currentFolder.name
                                    : 'Struktur Folder'}
                            </h1>
                        </div>
                    </div>

                    {currentFolder && (canUpload || canCreateSubfolder) && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                            {canUpload && (
                                <Link
                                    href={`/dokumen/upload?folder=${currentFolder.id}`}
                                    data-test="upload-document-button"
                                    className={cn(
                                        'inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[9px] px-4 text-[13px] font-semibold transition-colors',
                                        canCreateSubfolder
                                            ? 'border border-border bg-card text-foreground hover:bg-sidebar'
                                            : 'bg-primary px-5 text-primary-foreground hover:bg-primary/90',
                                    )}
                                >
                                    <Upload className="size-4" />
                                    Upload Dokumen
                                </Link>
                            )}

                            {canCreateSubfolder && (
                                <button
                                    type="button"
                                    onClick={() => setSubfolderModalOpen(true)}
                                    data-test="create-subfolder-button"
                                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                >
                                    <FolderPlus className="size-4" />
                                    Tambah Subfolder
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Toolbar: Search + List/Grid toggle */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={
                                currentFolder
                                    ? `Cari folder atau dokumen di ${currentFolder.name}...`
                                    : 'Cari folder...'
                            }
                            className="h-9 rounded-[9px] bg-card pl-9 text-[13px]"
                        />
                    </div>

                    <div
                        role="group"
                        aria-label="Mode tampilan folder"
                        className="inline-flex self-start rounded-[9px] border border-border bg-card p-1 sm:self-auto"
                    >
                        <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            aria-pressed={viewMode === 'list'}
                            className={cn(
                                'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-semibold transition-colors',
                                viewMode === 'list'
                                    ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <LayoutList className="size-3.5" />
                            List
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            aria-pressed={viewMode === 'grid'}
                            className={cn(
                                'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-semibold transition-colors',
                                viewMode === 'grid'
                                    ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <LayoutGrid className="size-3.5" />
                            Grid
                        </button>
                    </div>
                </div>

                {/* Folder & Document Content: Google Drive-style List or Grid */}
                {filteredFolders.length > 0 || filteredDocuments.length > 0 ? (
                    viewMode === 'list' ? (
                        <div className="overflow-hidden rounded-[14px] border border-border bg-card">
                            <div className="hidden items-center gap-4 border-b border-border bg-sidebar/40 px-4 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase sm:flex sm:px-5">
                                <div className="min-w-0 flex-1">Nama</div>
                                <div className="hidden w-36 shrink-0 md:block">
                                    Pemilik
                                </div>
                                <div className="w-32 shrink-0">Info</div>
                                <div className="hidden w-28 shrink-0 lg:block">
                                    Status
                                </div>
                                <div className="w-8 shrink-0" />
                            </div>

                            <div className="divide-y divide-border">
                                {filteredFolders.map((folder) => (
                                    <div
                                        key={`folder-${folder.id}`}
                                        onClick={() => openFolder(folder.id)}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                openFolder(folder.id);
                                            }
                                        }}
                                        data-test={`folder-row-${folder.id}`}
                                        className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-sidebar/50 focus-visible:bg-sidebar/50 focus-visible:outline-none sm:px-5"
                                    >
                                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                            <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-[#E4F3EC] text-primary dark:bg-primary/20 dark:text-emerald-300">
                                                <FolderIcon className="size-4.5" />
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[13.5px] font-semibold text-foreground">
                                                    {folder.name}
                                                </p>
                                                <p className="mt-0.5 truncate text-[12px] text-muted-foreground sm:hidden">
                                                    {folder.subfolderCount}{' '}
                                                    subfolder ·{' '}
                                                    {folder.documentCount}{' '}
                                                    dokumen
                                                </p>
                                            </div>
                                        </div>

                                        <div className="hidden w-36 shrink-0 truncate text-[12.5px] text-muted-foreground md:block">
                                            {folder.creatorName}
                                        </div>

                                        <div className="hidden w-32 shrink-0 truncate text-[12.5px] text-muted-foreground sm:block">
                                            {folder.documentCount} dok ·{' '}
                                            {folder.subfolderCount} sub
                                        </div>

                                        <div className="hidden w-28 shrink-0 lg:block">
                                            <span className="inline-flex items-center rounded-[6px] bg-sidebar px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                Folder
                                            </span>
                                        </div>

                                        <div className="flex w-8 shrink-0 justify-end">
                                            <ChevronRight className="size-4 text-muted-foreground" />
                                        </div>
                                    </div>
                                ))}

                                {filteredDocuments.map((doc) => {
                                    const badge = getDocumentStatusBadge(
                                        doc.status,
                                    );

                                    return (
                                        <div
                                            key={`doc-${doc.id}`}
                                            onClick={() => openDocument(doc)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (
                                                    e.key === 'Enter' ||
                                                    e.key === ' '
                                                ) {
                                                    e.preventDefault();
                                                    openDocument(doc);
                                                }
                                            }}
                                            data-test={`folder-doc-row-${doc.id}`}
                                            className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-sidebar/50 focus-visible:bg-sidebar/50 focus-visible:outline-none sm:px-5"
                                        >
                                            <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                                <span
                                                    className={cn(
                                                        'flex size-9 shrink-0 items-center justify-center rounded-[9px]',
                                                        doc.status ===
                                                            'rejected'
                                                            ? 'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300'
                                                            : 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300',
                                                    )}
                                                >
                                                    <FileText className="size-4.5" />
                                                </span>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <p className="truncate text-[13.5px] font-semibold text-foreground">
                                                            {doc.title}
                                                        </p>
                                                        <span className="text-[12px] text-muted-foreground">
                                                            {doc.version}
                                                        </span>
                                                        {doc.hasOcr && (
                                                            <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-[#E4F3EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                                                <ScanText className="size-2.5" />
                                                                OCR
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                                                        {doc.documentNumber}
                                                        {doc.tags.length > 0 &&
                                                            ` · ${doc.tags.map((t) => `#${t.name}`).join(' ')}`}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="hidden w-36 shrink-0 truncate text-[12.5px] text-muted-foreground md:block">
                                                {doc.ownerName}
                                            </div>

                                            <div className="hidden w-32 shrink-0 truncate text-[12.5px] text-muted-foreground sm:block">
                                                {doc.dateLabel}
                                            </div>

                                            <div className="hidden w-28 shrink-0 lg:block">
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center justify-center rounded-[6px] px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
                                                        badge.className,
                                                    )}
                                                >
                                                    {badge.label}
                                                </span>
                                            </div>

                                            <div
                                                className="flex w-8 shrink-0 justify-end"
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <DocumentActionMenu
                                                    doc={doc}
                                                    onOpenDetail={openDocument}
                                                    onSubmitReview={
                                                        handleSubmitReview
                                                    }
                                                    onDelete={
                                                        handleDeleteDocument
                                                    }
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {filteredFolders.length > 0 && (
                                <section className="space-y-2.5">
                                    <h2 className="text-[12.5px] font-semibold text-muted-foreground">
                                        Folder ({filteredFolders.length})
                                    </h2>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                        {filteredFolders.map((folder) => (
                                            <div
                                                key={`folder-grid-${folder.id}`}
                                                onClick={() =>
                                                    openFolder(folder.id)
                                                }
                                                role="button"
                                                tabIndex={0}
                                                onKeyDown={(e) => {
                                                    if (
                                                        e.key === 'Enter' ||
                                                        e.key === ' '
                                                    ) {
                                                        e.preventDefault();
                                                        openFolder(folder.id);
                                                    }
                                                }}
                                                data-test={`folder-card-${folder.id}`}
                                                className="group flex cursor-pointer items-center justify-between gap-3 rounded-[13px] border border-border bg-card px-3.5 py-3 transition-colors hover:border-primary/40 hover:bg-sidebar/40 focus-visible:border-primary focus-visible:outline-none"
                                            >
                                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-[#E4F3EC] text-primary dark:bg-primary/20 dark:text-emerald-300">
                                                        <FolderIcon className="size-4.5" />
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-[13.5px] font-semibold text-foreground">
                                                            {folder.name}
                                                        </p>
                                                        <p className="truncate text-[11.5px] text-muted-foreground">
                                                            {
                                                                folder.documentCount
                                                            }{' '}
                                                            dok ·{' '}
                                                            {
                                                                folder.subfolderCount
                                                            }{' '}
                                                            sub
                                                        </p>
                                                    </div>
                                                </div>

                                                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {filteredDocuments.length > 0 && (
                                <section className="space-y-2.5">
                                    <h2 className="text-[12.5px] font-semibold text-muted-foreground">
                                        Dokumen ({filteredDocuments.length})
                                    </h2>
                                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                        {filteredDocuments.map((doc) => {
                                            const badge =
                                                getDocumentStatusBadge(
                                                    doc.status,
                                                );

                                            return (
                                                <div
                                                    key={`doc-grid-${doc.id}`}
                                                    onClick={() =>
                                                        openDocument(doc)
                                                    }
                                                    role="button"
                                                    tabIndex={0}
                                                    onKeyDown={(e) => {
                                                        if (
                                                            e.key === 'Enter' ||
                                                            e.key === ' '
                                                        ) {
                                                            e.preventDefault();
                                                            openDocument(doc);
                                                        }
                                                    }}
                                                    data-test={`folder-doc-card-${doc.id}`}
                                                    className="group flex cursor-pointer flex-col justify-between rounded-[14px] border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-sidebar/40 focus-visible:border-primary focus-visible:outline-none"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex min-w-0 flex-1 items-center gap-2">
                                                            <span
                                                                className={cn(
                                                                    'flex size-7 shrink-0 items-center justify-center rounded-[7px]',
                                                                    doc.status ===
                                                                        'rejected'
                                                                        ? 'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300'
                                                                        : 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300',
                                                                )}
                                                            >
                                                                <FileText className="size-3.5" />
                                                            </span>
                                                            <p className="truncate text-[13.5px] font-semibold text-foreground">
                                                                {doc.title}
                                                            </p>
                                                        </div>

                                                        <div
                                                            onClick={(e) =>
                                                                e.stopPropagation()
                                                            }
                                                        >
                                                            <DocumentActionMenu
                                                                doc={doc}
                                                                onOpenDetail={
                                                                    openDocument
                                                                }
                                                                onSubmitReview={
                                                                    handleSubmitReview
                                                                }
                                                                onDelete={
                                                                    handleDeleteDocument
                                                                }
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="relative mt-3 flex h-28 flex-col items-center justify-center rounded-[10px] border border-border/70 bg-sidebar/50 px-3">
                                                        <span
                                                            className={cn(
                                                                'flex size-11 items-center justify-center rounded-[12px]',
                                                                doc.status ===
                                                                    'rejected'
                                                                    ? 'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300'
                                                                    : 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300',
                                                            )}
                                                        >
                                                            <FileText className="size-5.5" />
                                                        </span>
                                                        <span className="mt-2 text-[11.5px] font-medium text-muted-foreground">
                                                            {doc.documentNumber}
                                                        </span>

                                                        <span
                                                            className={cn(
                                                                'absolute top-2 right-2 inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-[10px] font-semibold',
                                                                badge.className,
                                                            )}
                                                        >
                                                            {badge.label}
                                                        </span>

                                                        {doc.hasOcr && (
                                                            <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 rounded-[5px] bg-[#E4F3EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                                                <ScanText className="size-2.5" />
                                                                OCR
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                                                        <span className="truncate">
                                                            {doc.ownerName}
                                                        </span>
                                                        <span className="shrink-0">
                                                            {doc.version} ·{' '}
                                                            {doc.dateLabel}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}
                        </div>
                    )
                ) : (
                    <div className="rounded-[14px] border border-border bg-card px-5 py-12 text-center">
                        <p className="text-sm text-muted-foreground">
                            {searchQuery.trim()
                                ? 'Tidak ada folder atau dokumen yang sesuai dengan pencarian.'
                                : currentFolder
                                  ? `Folder "${currentFolder.name}" masih kosong.`
                                  : 'Belum ada folder yang dibuat.'}
                        </p>
                    </div>
                )}
            </div>

            <SubfolderFormModal
                open={subfolderModalOpen}
                onOpenChange={setSubfolderModalOpen}
                parentFolder={currentFolder}
            />

            <ConfirmDeleteDialog
                open={pendingDeleteDoc !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setPendingDeleteDoc(null);
                    }
                }}
                description={`Apakah Anda yakin ingin menghapus dokumen "${pendingDeleteDoc?.title ?? ''}"? Tindakan ini tidak dapat dikembalikan dari daftar folder.`}
                confirmLabel="Ya, Hapus"
                isProcessing={isDeleting}
                onConfirm={confirmDeleteDocument}
            />
        </>
    );
}

function DocumentActionMenu({
    doc,
    onOpenDetail,
    onSubmitReview,
    onDelete,
}: {
    doc: DocumentItem;
    onOpenDetail: (doc: DocumentItem) => void;
    onSubmitReview: (doc: DocumentItem) => void;
    onDelete: (doc: DocumentItem) => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Aksi untuk ${doc.title}`}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-sidebar hover:text-foreground"
                >
                    <MoreHorizontal className="size-4" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 rounded-[10px]">
                <DropdownMenuItem
                    onClick={() => onOpenDetail(doc)}
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <Info className="size-3.5" />
                    Lihat detail
                </DropdownMenuItem>

                {doc.hasFile && (
                    <DropdownMenuItem
                        asChild
                        className="cursor-pointer gap-2 text-[13px]"
                    >
                        <a href={`/dokumen/${doc.id}/unduh`}>
                            <Download className="size-3.5" />
                            Unduh file
                        </a>
                    </DropdownMenuItem>
                )}

                {(doc.status === 'draft' || doc.status === 'rejected') && (
                    <DropdownMenuItem
                        onClick={() => onSubmitReview(doc)}
                        className="cursor-pointer gap-2 text-[13px]"
                    >
                        <Send className="size-3.5" />
                        Ajukan review
                    </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />

                <DropdownMenuItem
                    onClick={() => onDelete(doc)}
                    variant="destructive"
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <Trash2 className="size-3.5" />
                    Hapus ke Trash
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
