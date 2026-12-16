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
    Pencil,
    ScanText,
    Search,
    Send,
    Shield,
    Trash2,
    Upload,
    UserPlus,
    X,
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
import type {
    AssignableUserItem,
    DocumentItem,
    FolderBreadcrumb,
    FolderItem,
} from '@/types';

type FolderAccessPageProps = {
    currentFolder: FolderItem | null;
    breadcrumbs: FolderBreadcrumb[];
    folders: FolderItem[];
    documents: DocumentItem[];
    assignableUsers: AssignableUserItem[];
};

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

function FolderFormModal({
    open,
    onOpenChange,
    mode,
    targetFolder,
    parentFolder,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: 'create' | 'rename';
    targetFolder: FolderItem | null;
    parentFolder: FolderItem | null;
}) {
    const form = useForm({
        name: '',
        parent_id: parentFolder?.id ?? null,
    });

    useEffect(() => {
        if (open) {
            form.setData({
                name:
                    mode === 'rename' && targetFolder ? targetFolder.name : '',
                parent_id: parentFolder?.id ?? null,
            });
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, mode, targetFolder, parentFolder]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (mode === 'rename' && targetFolder) {
            form.patch(`/admin/folder-akses/${targetFolder.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Folder berhasil diubah menjadi "${form.data.name}".`,
                    );
                    onOpenChange(false);
                },
            });

            return;
        }

        form.post('/admin/folder-akses', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    parentFolder
                        ? `Subfolder "${form.data.name}" berhasil ditambahkan.`
                        : `Folder "${form.data.name}" berhasil ditambahkan.`,
                );
                onOpenChange(false);
            },
        });
    };

    const title =
        mode === 'rename'
            ? 'Ganti nama folder'
            : parentFolder
              ? 'Tambah subfolder'
              : 'Folder baru';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-0 overflow-hidden rounded-[16px] p-6 sm:max-w-[420px]">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-[18px] font-bold tracking-[-0.01em] text-foreground">
                        {title}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {mode === 'rename'
                            ? 'Ubah nama folder yang dipilih.'
                            : 'Buat folder baru dalam struktur penyimpanan.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                    {mode === 'create' && parentFolder && (
                        <div className="rounded-[10px] border border-border bg-sidebar/60 px-3.5 py-2.5">
                            <p className="text-[11.5px] font-medium text-muted-foreground">
                                Lokasi induk
                            </p>
                            <p className="mt-0.5 truncate text-[13px] font-semibold text-foreground">
                                {parentFolder.path}
                            </p>
                        </div>
                    )}

                    <div>
                        <Label
                            htmlFor="folder-name"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Nama folder
                        </Label>
                        <Input
                            id="folder-name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            placeholder={
                                parentFolder
                                    ? 'Mis. Onboarding'
                                    : 'Mis. Kepegawaian'
                            }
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
                                : mode === 'rename'
                                  ? 'Simpan perubahan'
                                  : parentFolder
                                    ? 'Simpan subfolder'
                                    : 'Simpan folder'}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function FolderDetailModal({
    folder,
    open,
    onOpenChange,
    assignableUsers,
    onRequestAddSubfolder,
    onRequestRename,
    onRequestDelete,
}: {
    folder: FolderItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    assignableUsers: AssignableUserItem[];
    onRequestAddSubfolder: (folder: FolderItem) => void;
    onRequestRename: (folder: FolderItem) => void;
    onRequestDelete: (folder: FolderItem) => void;
}) {
    const accessForm = useForm({
        user_id: '',
        role: 'contributor' as 'contributor' | 'reviewer',
    });

    useEffect(() => {
        if (open) {
            accessForm.reset();
            accessForm.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, folder?.id]);

    if (!folder) {
        return null;
    }

    const assignedUserIds = new Set(folder.accesses.map((item) => item.userId));
    const availableUsers = assignableUsers.filter(
        (user) => !assignedUserIds.has(user.id),
    );
    const selectedAssignableUser = availableUsers.find(
        (user) => String(user.id) === accessForm.data.user_id,
    );
    const canAssignReviewer = selectedAssignableUser?.role === 'manajer';

    const handleAddAccess = (e: React.FormEvent) => {
        e.preventDefault();

        if (!accessForm.data.user_id) {
            return;
        }

        accessForm.post(`/admin/folder-akses/${folder.id}/akses`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Akses folder berhasil ditambahkan.');
                accessForm.reset();
            },
        });
    };

    const [pendingDeleteAccess, setPendingDeleteAccess] = useState<{
        accessId: number;
        userName: string;
    } | null>(null);
    const [isRemovingAccess, setIsRemovingAccess] = useState(false);

    const handleRemoveAccess = (accessId: number, userName: string) => {
        setPendingDeleteAccess({ accessId, userName });
    };

    const confirmRemoveAccess = () => {
        if (!pendingDeleteAccess) {
            return;
        }

        setIsRemovingAccess(true);
        router.delete(
            `/admin/folder-akses/${folder.id}/akses/${pendingDeleteAccess.accessId}`,
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Akses ${pendingDeleteAccess.userName} dihapus dari folder.`,
                    );
                },
                onFinish: () => {
                    setIsRemovingAccess(false);
                    setPendingDeleteAccess(null);
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto rounded-[16px] p-6 sm:max-w-lg">
                <DialogHeader className="text-left">
                    <div className="flex items-center gap-3.5 pr-6">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-[11px] bg-[#E4F3EC] text-primary dark:bg-primary/20 dark:text-emerald-300">
                            <FolderIcon className="size-5" />
                        </span>
                        <div className="min-w-0">
                            <DialogTitle className="truncate text-[18px] font-bold tracking-[-0.01em] text-foreground">
                                {folder.name}
                            </DialogTitle>
                            <DialogDescription className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                {folder.path}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="mt-5 space-y-5">
                    <div className="space-y-2.5 text-[13px]">
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-muted-foreground">Induk</span>
                            <span className="font-semibold text-foreground">
                                {folder.parentName ?? 'Root'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                                Dibuat oleh
                            </span>
                            <span className="font-semibold text-foreground">
                                {folder.creatorName}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                                Dibuat
                            </span>
                            <span className="font-semibold text-foreground">
                                {folder.createdAt}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                                Dokumen
                            </span>
                            <span className="font-semibold text-foreground">
                                {folder.documentCount}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-muted-foreground">
                                Subfolder
                            </span>
                            <span className="font-semibold text-foreground">
                                {folder.subfolderCount}
                            </span>
                        </div>
                    </div>

                    <div className="border-t border-border pt-4">
                        <div className="flex items-center justify-between">
                            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
                                <Shield className="size-3.5 text-primary" />
                                Akses Folder
                            </p>
                            <span className="text-[11.5px] text-muted-foreground">
                                {folder.accesses.length} pengguna
                            </span>
                        </div>

                        {folder.accesses.length > 0 ? (
                            <div className="mt-2.5 max-h-40 space-y-2 overflow-y-auto pr-1">
                                {folder.accesses.map((access) => (
                                    <div
                                        key={access.id}
                                        className="flex items-center justify-between gap-2 rounded-[9px] border border-border bg-sidebar/40 px-3 py-2"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-[12.5px] font-semibold text-foreground">
                                                {access.userName}
                                            </p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {access.userEmail}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span
                                                className={cn(
                                                    'inline-flex items-center rounded-[6px] px-2 py-0.5 text-[11px] font-semibold',
                                                    access.role === 'reviewer'
                                                        ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300'
                                                        : 'bg-[#EEF2F0] text-[#49544F] dark:bg-muted dark:text-muted-foreground',
                                                )}
                                            >
                                                {access.role === 'reviewer'
                                                    ? 'Reviewer'
                                                    : 'Contributor'}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Hapus akses ${access.userName}`}
                                                onClick={() =>
                                                    handleRemoveAccess(
                                                        access.id,
                                                        access.userName,
                                                    )
                                                }
                                                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                            >
                                                <X className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-2 text-[12px] text-muted-foreground">
                                Belum ada pengguna yang diberi akses ke folder
                                ini.
                            </p>
                        )}

                        {availableUsers.length > 0 && (
                            <div className="mt-3 space-y-1.5">
                                <form
                                    onSubmit={handleAddAccess}
                                    className="flex items-center gap-2"
                                >
                                    <select
                                        value={accessForm.data.user_id}
                                        onChange={(e) => {
                                            const nextUserId = e.target.value;
                                            const nextUser =
                                                availableUsers.find(
                                                    (u) =>
                                                        String(u.id) ===
                                                        nextUserId,
                                                );
                                            accessForm.setData((prev) => ({
                                                ...prev,
                                                user_id: nextUserId,
                                                role:
                                                    nextUser &&
                                                    nextUser.role !==
                                                        'manajer' &&
                                                    prev.role === 'reviewer'
                                                        ? 'contributor'
                                                        : prev.role,
                                            }));
                                        }}
                                        aria-label="Pilih pengguna"
                                        className="h-9 min-w-0 flex-1 rounded-[8px] border border-input bg-background px-2.5 text-[12.5px] text-foreground focus:border-primary focus:outline-none"
                                    >
                                        <option value="">
                                            Tambah pengguna...
                                        </option>
                                        {availableUsers.map((user) => (
                                            <option
                                                key={user.id}
                                                value={user.id}
                                            >
                                                {user.name} (
                                                {user.role === 'manajer'
                                                    ? 'Manajer'
                                                    : 'Staff'}
                                                )
                                            </option>
                                        ))}
                                    </select>

                                    <select
                                        value={accessForm.data.role}
                                        onChange={(e) =>
                                            accessForm.setData(
                                                'role',
                                                e.target.value as
                                                    | 'contributor'
                                                    | 'reviewer',
                                            )
                                        }
                                        aria-label="Peran akses"
                                        className="h-9 rounded-[8px] border border-input bg-background px-2.5 text-[12.5px] text-foreground focus:border-primary focus:outline-none"
                                    >
                                        <option value="contributor">
                                            Contributor
                                        </option>
                                        <option
                                            value="reviewer"
                                            disabled={
                                                Boolean(
                                                    selectedAssignableUser,
                                                ) && !canAssignReviewer
                                            }
                                        >
                                            Reviewer
                                            {selectedAssignableUser &&
                                            !canAssignReviewer
                                                ? ' (Khusus Manajer)'
                                                : ''}
                                        </option>
                                    </select>

                                    <button
                                        type="submit"
                                        disabled={
                                            !accessForm.data.user_id ||
                                            accessForm.processing
                                        }
                                        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[8px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                                    >
                                        <UserPlus className="size-3.5" />
                                        Tambah
                                    </button>
                                </form>

                                {accessForm.errors.role && (
                                    <p className="text-[11.5px] text-destructive">
                                        {accessForm.errors.role}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="space-y-3 border-t border-border pt-5">
                        <button
                            type="button"
                            onClick={() => {
                                onOpenChange(false);
                                onRequestAddSubfolder(folder);
                            }}
                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            Tambah Subfolder
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                onOpenChange(false);
                                onRequestRename(folder);
                            }}
                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] border border-border bg-background px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                        >
                            Ganti nama
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                onOpenChange(false);
                                onRequestDelete(folder);
                            }}
                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-[#FDE8E8] px-4 text-[13px] font-semibold text-[#C83232] transition-colors hover:bg-[#FBD5D5] dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60"
                        >
                            Hapus folder
                        </button>

                        <p className="pt-1.5 text-center text-[11.5px] text-muted-foreground">
                            Folder dipindahkan ke Trash dan bisa dipulihkan.
                        </p>
                    </div>
                </div>
            </DialogContent>

            <ConfirmDeleteDialog
                open={pendingDeleteAccess !== null}
                onOpenChange={(open) => {
                    if (!open && !isRemovingAccess) {
                        setPendingDeleteAccess(null);
                    }
                }}
                description={`Apakah Anda yakin ingin menghapus akses "${pendingDeleteAccess?.userName ?? ''}" dari folder ini? Tindakan ini tidak dapat dikembalikan.`}
                confirmLabel="Ya, Hapus"
                isProcessing={isRemovingAccess}
                onConfirm={confirmRemoveAccess}
            />
        </Dialog>
    );
}

export default function FolderAccessIndex({
    currentFolder,
    breadcrumbs,
    folders,
    documents,
    assignableUsers,
}: FolderAccessPageProps) {
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
    const [searchQuery, setSearchQuery] = useState('');

    const [formModalOpen, setFormModalOpen] = useState(false);
    const [formMode, setFormMode] = useState<'create' | 'rename'>('create');
    const [formTargetFolder, setFormTargetFolder] = useState<FolderItem | null>(
        null,
    );
    const [formParentFolder, setFormParentFolder] = useState<FolderItem | null>(
        null,
    );

    const [detailFolder, setDetailFolder] = useState<FolderItem | null>(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);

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
        router.visit(`/admin/folder-akses/${folderId}`);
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

    const [pendingDelete, setPendingDelete] = useState<
        | { type: 'document'; doc: DocumentItem }
        | { type: 'folder'; folder: FolderItem }
        | null
    >(null);
    const [isDeletingItem, setIsDeletingItem] = useState(false);

    const handleDeleteDocument = (doc: DocumentItem) => {
        setPendingDelete({ type: 'document', doc });
    };

    const openCreateModal = (parent: FolderItem | null) => {
        setFormMode('create');
        setFormTargetFolder(null);
        setFormParentFolder(parent);
        setFormModalOpen(true);
    };

    const openRenameModal = (folder: FolderItem) => {
        setFormMode('rename');
        setFormTargetFolder(folder);
        setFormParentFolder(null);
        setFormModalOpen(true);
    };

    const openDetailModal = (folder: FolderItem) => {
        setDetailFolder(folder);
        setDetailModalOpen(true);
    };

    const handleDeleteFolder = (folder: FolderItem) => {
        setPendingDelete({ type: 'folder', folder });
    };

    const confirmDeleteItem = () => {
        if (!pendingDelete) {
            return;
        }

        setIsDeletingItem(true);

        if (pendingDelete.type === 'document') {
            const { doc } = pendingDelete;
            router.delete(`/dokumen/${doc.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`"${doc.title}" dipindahkan ke Trash.`);
                },
                onFinish: () => {
                    setIsDeletingItem(false);
                    setPendingDelete(null);
                },
            });
            return;
        }

        const { folder } = pendingDelete;
        router.delete(`/admin/folder-akses/${folder.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Folder "${folder.name}" dipindahkan ke Trash.`);
            },
            onFinish: () => {
                setIsDeletingItem(false);
                setPendingDelete(null);
            },
        });
    };

    // Keep detail modal synced if currentFolder or folders update after inertia reload
    const activeDetailFolder = useMemo(() => {
        if (!detailFolder) {
            return null;
        }

        if (currentFolder && currentFolder.id === detailFolder.id) {
            return currentFolder;
        }

        return (
            folders.find((item) => item.id === detailFolder.id) ?? detailFolder
        );
    }, [detailFolder, currentFolder, folders]);

    const backUrl =
        breadcrumbs.length > 1
            ? `/admin/folder-akses/${breadcrumbs[breadcrumbs.length - 2].id}`
            : '/admin/folder-akses';

    return (
        <>
            <Head
                title={currentFolder ? currentFolder.name : 'Folder & Akses'}
            />

            <div className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        {currentFolder ? (
                            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground">
                                <Link
                                    href="/admin/folder-akses"
                                    className="transition-colors hover:text-foreground"
                                >
                                    Folder &amp; Akses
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
                                                    href={`/admin/folder-akses/${crumb.id}`}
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
                                Folder &amp; Akses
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

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        {currentFolder && (
                            <>
                                <button
                                    type="button"
                                    onClick={() =>
                                        openDetailModal(currentFolder)
                                    }
                                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[9px] border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                                >
                                    <Info className="size-4 text-muted-foreground" />
                                    Detail &amp; Akses
                                </button>

                                <Link
                                    href={`/dokumen/upload?folder=${currentFolder.id}`}
                                    data-test="upload-document-button"
                                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[9px] border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                                >
                                    <Upload className="size-4 text-muted-foreground" />
                                    Upload Dokumen
                                </Link>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => openCreateModal(currentFolder)}
                            data-test="create-folder-button"
                            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            <FolderPlus className="size-4" />
                            {currentFolder ? 'Tambah Subfolder' : 'Folder Baru'}
                        </button>
                    </div>
                </div>

                {/* Toolbar: Search + List/Grid toggle (Google Drive style) */}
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
                                                {folder.accesses.length} akses
                                            </span>
                                        </div>

                                        <div
                                            className="flex w-8 shrink-0 justify-end"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <FolderActionMenu
                                                folder={folder}
                                                onOpenDetail={openDetailModal}
                                                onAddSubfolder={openCreateModal}
                                                onRename={openRenameModal}
                                                onDelete={handleDeleteFolder}
                                            />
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

                                                <div
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                >
                                                    <FolderActionMenu
                                                        folder={folder}
                                                        onOpenDetail={
                                                            openDetailModal
                                                        }
                                                        onAddSubfolder={
                                                            openCreateModal
                                                        }
                                                        onRename={
                                                            openRenameModal
                                                        }
                                                        onDelete={
                                                            handleDeleteFolder
                                                        }
                                                    />
                                                </div>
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

            <FolderFormModal
                open={formModalOpen}
                onOpenChange={setFormModalOpen}
                mode={formMode}
                targetFolder={formTargetFolder}
                parentFolder={formParentFolder}
            />

            <FolderDetailModal
                folder={activeDetailFolder}
                open={detailModalOpen}
                onOpenChange={setDetailModalOpen}
                assignableUsers={assignableUsers}
                onRequestAddSubfolder={(folder) => openCreateModal(folder)}
                onRequestRename={(folder) => openRenameModal(folder)}
                onRequestDelete={handleDeleteFolder}
            />

            <ConfirmDeleteDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeletingItem) {
                        setPendingDelete(null);
                    }
                }}
                description={
                    pendingDelete?.type === 'document'
                        ? `Apakah Anda yakin ingin menghapus dokumen "${pendingDelete.doc.title}"? Tindakan ini tidak dapat dikembalikan dari daftar folder.`
                        : `Apakah Anda yakin ingin menghapus folder "${pendingDelete?.folder.name ?? ''}"? Tindakan ini tidak dapat dikembalikan dari daftar folder.`
                }
                confirmLabel="Ya, Hapus"
                isProcessing={isDeletingItem}
                onConfirm={confirmDeleteItem}
            />
        </>
    );
}

function FolderActionMenu({
    folder,
    onOpenDetail,
    onAddSubfolder,
    onRename,
    onDelete,
}: {
    folder: FolderItem;
    onOpenDetail: (folder: FolderItem) => void;
    onAddSubfolder: (folder: FolderItem) => void;
    onRename: (folder: FolderItem) => void;
    onDelete: (folder: FolderItem) => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Aksi untuk ${folder.name}`}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-sidebar hover:text-foreground"
                >
                    <MoreHorizontal className="size-4" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-[10px]">
                <DropdownMenuItem
                    onClick={() => onOpenDetail(folder)}
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <Info className="size-3.5" />
                    Detail &amp; Akses
                </DropdownMenuItem>
                <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <Link href={`/dokumen/upload?folder=${folder.id}`}>
                        <Upload className="size-3.5" />
                        Upload Dokumen
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => onAddSubfolder(folder)}
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <FolderPlus className="size-3.5" />
                    Tambah Subfolder
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => onRename(folder)}
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <Pencil className="size-3.5" />
                    Ganti nama
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={() => onDelete(folder)}
                    variant="destructive"
                    className="cursor-pointer gap-2 text-[13px]"
                >
                    <Trash2 className="size-3.5" />
                    Hapus folder
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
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
