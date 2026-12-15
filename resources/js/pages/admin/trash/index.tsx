import { Head, router } from '@inertiajs/react';
import { FileText, Folder as FolderIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { TrashedDocumentItem, TrashedFolderItem } from '@/types';

type TrashPageProps = {
    documents: TrashedDocumentItem[];
    folders: TrashedFolderItem[];
};

type PendingForceDelete =
    | { type: 'document'; id: number; name: string }
    | { type: 'folder'; id: number; name: string };

export default function TrashIndex({ documents, folders }: TrashPageProps) {
    const [activeTab, setActiveTab] = useState<'documents' | 'folders'>(
        'documents',
    );
    const [processingKey, setProcessingKey] = useState<string | null>(null);
    const [pendingDelete, setPendingDelete] =
        useState<PendingForceDelete | null>(null);

    const handleRestoreDocument = (doc: TrashedDocumentItem) => {
        const key = `restore-doc-${doc.id}`;
        setProcessingKey(key);

        router.post(
            `/admin/trash/dokumen/${doc.id}/pulihkan`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Dokumen "${doc.title}" berhasil dipulihkan.`);
                },
                onFinish: () => setProcessingKey(null),
            },
        );
    };

    const handleRestoreFolder = (folder: TrashedFolderItem) => {
        const key = `restore-folder-${folder.id}`;
        setProcessingKey(key);

        router.post(
            `/admin/trash/folder/${folder.id}/pulihkan`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Folder "${folder.name}" berhasil dipulihkan.`);
                },
                onFinish: () => setProcessingKey(null),
            },
        );
    };

    const confirmForceDelete = () => {
        if (!pendingDelete) {
            return;
        }

        const key = `delete-${pendingDelete.type}-${pendingDelete.id}`;
        setProcessingKey(key);

        const url =
            pendingDelete.type === 'document'
                ? `/admin/trash/dokumen/${pendingDelete.id}`
                : `/admin/trash/folder/${pendingDelete.id}`;

        const label =
            pendingDelete.type === 'document' ? 'Dokumen' : 'Folder';

        router.delete(url, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    `${label} "${pendingDelete.name}" dihapus permanen.`,
                );
                setPendingDelete(null);
            },
            onError: (errors) => {
                if (errors.trash) {
                    toast.error(errors.trash);
                }
            },
            onFinish: () => setProcessingKey(null),
        });
    };

    return (
        <>
            <Head title="Trash" />

            <div className="space-y-5">
                <div>
                    <p className="text-[12.5px] font-medium text-muted-foreground">
                        Item yang dihapus dari dokumen dan folder
                    </p>
                    <h1 className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                        Trash
                    </h1>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab('documents')}
                        aria-pressed={activeTab === 'documents'}
                        className={cn(
                            'inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-[12.5px] font-semibold transition-colors',
                            activeTab === 'documents'
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-card text-muted-foreground hover:text-foreground',
                        )}
                    >
                        Dokumen ({documents.length})
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('folders')}
                        aria-pressed={activeTab === 'folders'}
                        className={cn(
                            'inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-[12.5px] font-semibold transition-colors',
                            activeTab === 'folders'
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-card text-muted-foreground hover:text-foreground',
                        )}
                    >
                        Folder ({folders.length})
                    </button>
                </div>

                {/* List Card */}
                <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                    {activeTab === 'documents' ? (
                        documents.length > 0 ? (
                            documents.map((doc) => {
                                const isRestoring =
                                    processingKey === `restore-doc-${doc.id}`;

                                return (
                                    <div
                                        key={doc.id}
                                        data-test={`trash-doc-row-${doc.id}`}
                                        className="flex flex-col justify-between gap-4 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5"
                                    >
                                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EEF2F0] text-[#6E7772] dark:bg-muted dark:text-muted-foreground">
                                                <FileText className="size-4.5" />
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-baseline gap-2">
                                                    <p className="truncate text-[14px] font-semibold text-foreground">
                                                        {doc.title}
                                                    </p>
                                                    <span className="text-[12.5px] text-muted-foreground">
                                                        {doc.version}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                                    Dihapus {doc.deletedAt} oleh{' '}
                                                    {doc.deletedBy} · dari{' '}
                                                    {doc.folderName}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2.5">
                                            <button
                                                type="button"
                                                disabled={isRestoring}
                                                onClick={() =>
                                                    handleRestoreDocument(doc)
                                                }
                                                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-background px-4 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-sidebar disabled:opacity-60"
                                            >
                                                {isRestoring
                                                    ? 'Memulihkan...'
                                                    : 'Pulihkan'}
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isRestoring}
                                                onClick={() =>
                                                    setPendingDelete({
                                                        type: 'document',
                                                        id: doc.id,
                                                        name: doc.title,
                                                    })
                                                }
                                                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-[#FDE8E8] px-4 text-[12.5px] font-semibold text-[#C83232] transition-colors hover:bg-[#FBD5D5] disabled:opacity-60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60"
                                            >
                                                Hapus permanen
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                                Tidak ada dokumen di Trash.
                            </div>
                        )
                    ) : folders.length > 0 ? (
                        folders.map((folder) => {
                            const isRestoring =
                                processingKey === `restore-folder-${folder.id}`;

                            return (
                                <div
                                    key={folder.id}
                                    data-test={`trash-folder-row-${folder.id}`}
                                    className="flex flex-col justify-between gap-4 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5"
                                >
                                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EEF2F0] text-[#6E7772] dark:bg-muted dark:text-muted-foreground">
                                            <FolderIcon className="size-4.5" />
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[14px] font-semibold text-foreground">
                                                {folder.name}
                                            </p>
                                            <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                                Dihapus {folder.deletedAt} oleh{' '}
                                                {folder.deletedBy} · dari{' '}
                                                {folder.parentName}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2.5">
                                        <button
                                            type="button"
                                            disabled={isRestoring}
                                            onClick={() =>
                                                handleRestoreFolder(folder)
                                            }
                                            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-background px-4 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-sidebar disabled:opacity-60"
                                        >
                                            {isRestoring
                                                ? 'Memulihkan...'
                                                : 'Pulihkan'}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isRestoring}
                                            onClick={() =>
                                                setPendingDelete({
                                                    type: 'folder',
                                                    id: folder.id,
                                                    name: folder.name,
                                                })
                                            }
                                            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-[#FDE8E8] px-4 text-[12.5px] font-semibold text-[#C83232] transition-colors hover:bg-[#FBD5D5] disabled:opacity-60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60"
                                        >
                                            Hapus permanen
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                            Tidak ada folder di Trash.
                        </div>
                    )}
                </div>

                <p className="text-[12px] text-muted-foreground">
                    Hapus permanen tidak dapat dibatalkan dan tercatat di Audit Log.
                </p>
            </div>

            <Dialog
                open={pendingDelete !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setPendingDelete(null);
                    }
                }}
            >
                <DialogContent className="gap-0 overflow-hidden rounded-[16px] p-6 sm:max-w-[420px]">
                    <DialogHeader className="text-left">
                        <DialogTitle className="text-[18px] font-bold tracking-[-0.01em] text-foreground">
                            Hapus permanen?
                        </DialogTitle>
                        <DialogDescription className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                            {pendingDelete?.type === 'document'
                                ? `Dokumen "${pendingDelete.name}" akan dihapus permanen dan tidak dapat dikembalikan.`
                                : `Folder "${pendingDelete?.name ?? ''}" akan dihapus permanen dan tidak dapat dikembalikan.`}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-6 flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={() => setPendingDelete(null)}
                            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-background px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            disabled={processingKey !== null}
                            onClick={confirmForceDelete}
                            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] bg-[#C83232] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B02828] disabled:opacity-60"
                        >
                            {processingKey !== null
                                ? 'Menghapus...'
                                : 'Hapus permanen'}
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
