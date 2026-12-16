import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    ChevronRight,
    Download,
    FileText,
    Folder as FolderIcon,
    Info,
    MoreHorizontal,
    ScanText,
    Send,
    Trash2,
    Upload,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type {
    DocumentBreadcrumb,
    DocumentFilters,
    DocumentFolderNode,
    DocumentItem,
    DocumentOption,
} from '@/types';

type DocumentsPageProps = {
    documents: DocumentItem[];
    totalDocumentsCount: number;
    folderTree: DocumentFolderNode[];
    breadcrumbs: DocumentBreadcrumb[];
    selectedFolderName: string;
    filters: DocumentFilters;
    tagOptions: DocumentOption[];
    ownerOptions: DocumentOption[];
    folderOptions: DocumentOption[];
};

const STATUS_OPTIONS: DocumentOption[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'pending_review', label: 'Pending Review' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
];

const RANGE_OPTIONS: DocumentOption[] = [
    { value: '7d', label: '7 hari terakhir' },
    { value: '30d', label: '30 hari terakhir' },
];

function getStatusBadge(status: DocumentItem['status']): {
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

function FilterPillDropdown({
    label,
    allLabel,
    value,
    options,
    onChange,
}: {
    label: string;
    allLabel: string;
    value: string;
    options: DocumentOption[];
    onChange: (nextValue: string) => void;
}) {
    const selectedOption = options.find((opt) => opt.value === value);
    const displayText =
        value === 'all' ? label : (selectedOption?.label ?? label);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-sidebar',
                        value !== 'all' && 'border-primary/40',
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
                <DropdownMenuItem
                    onClick={() => onChange('all')}
                    className="cursor-pointer justify-between text-[12.5px]"
                >
                    <span>{allLabel}</span>
                    {value === 'all' && (
                        <Check className="size-3.5 text-primary" />
                    )}
                </DropdownMenuItem>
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

function FolderTreeBranch({
    nodes,
    selectedFolderId,
    onSelectFolder,
    depth = 0,
}: {
    nodes: DocumentFolderNode[];
    selectedFolderId: string;
    onSelectFolder: (folderId: string) => void;
    depth?: number;
}) {
    return (
        <div className="space-y-0.5">
            {nodes.map((node) => {
                const isSelected = selectedFolderId === String(node.id);

                return (
                    <div key={node.id}>
                        <button
                            type="button"
                            onClick={() => onSelectFolder(String(node.id))}
                            style={{
                                paddingLeft: `${10 + depth * 16}px`,
                            }}
                            className={cn(
                                'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] py-2 pr-2.5 text-left text-[13px] transition-colors',
                                isSelected
                                    ? 'bg-[#E4F3EC]/80 font-semibold text-primary dark:bg-primary/20 dark:text-emerald-300'
                                    : 'font-medium text-foreground/85 hover:bg-sidebar/70',
                            )}
                        >
                            <span className="flex min-w-0 items-center gap-2">
                                <FolderIcon
                                    className={cn(
                                        'size-4 shrink-0',
                                        isSelected
                                            ? 'text-primary dark:text-emerald-300'
                                            : 'text-muted-foreground',
                                    )}
                                />
                                <span className="truncate">{node.name}</span>
                            </span>

                            <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">
                                {node.documentCount}
                            </span>
                        </button>

                        {node.children.length > 0 && (
                            <FolderTreeBranch
                                nodes={node.children}
                                selectedFolderId={selectedFolderId}
                                onSelectFolder={onSelectFolder}
                                depth={depth + 1}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export default function DocumentsIndex({
    documents,
    totalDocumentsCount,
    folderTree,
    breadcrumbs,
    selectedFolderName,
    filters,
    tagOptions,
    ownerOptions,
}: DocumentsPageProps) {
    const { auth } = usePage().props;
    const isAdmin = auth.roles?.includes('admin');

    const applyFilter = (next: Partial<DocumentFilters>) => {
        router.get(
            '/dokumen',
            {
                folder: next.folder ?? filters.folder,
                status: next.status ?? filters.status,
                tag: next.tag ?? filters.tag,
                owner: next.owner ?? filters.owner,
                range: next.range ?? filters.range,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSubmitReview = (doc: DocumentItem) => {
        router.post(
            `/dokumen/${doc.id}/ajukan-review`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Dokumen "${doc.title}" diajukan untuk review.`,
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
                    `Dokumen "${pendingDeleteDoc.title}" dipindahkan ke Trash.`,
                );
            },
            onFinish: () => {
                setIsDeleting(false);
                setPendingDeleteDoc(null);
            },
        });
    };

    const openDetail = (doc: DocumentItem) => {
        router.visit(`/dokumen/${doc.id}`);
    };

    return (
        <>
            <Head title={selectedFolderName} />

            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-muted-foreground">
                            <button
                                type="button"
                                onClick={() => applyFilter({ folder: 'all' })}
                                className="cursor-pointer transition-colors hover:text-foreground"
                            >
                                Dokumen
                            </button>
                            {breadcrumbs.slice(0, -1).map((crumb) => (
                                <span
                                    key={crumb.id}
                                    className="inline-flex items-center gap-1"
                                >
                                    <ChevronRight className="size-3.5" />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            applyFilter({
                                                folder: String(crumb.id),
                                            })
                                        }
                                        className="cursor-pointer transition-colors hover:text-foreground"
                                    >
                                        {crumb.name}
                                    </button>
                                </span>
                            ))}
                        </div>
                        <h1 className="mt-0.5 truncate text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                            {selectedFolderName}
                        </h1>
                    </div>

                    {filters.folder !== 'all' && (
                        <Link
                            href={`/dokumen/upload?folder=${filters.folder}`}
                            className="inline-flex h-9.5 shrink-0 items-center gap-2 rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            <Upload className="size-4" />
                            <span>Upload Dokumen</span>
                        </Link>
                    )}
                </div>

                {/* Main 2-column layout: Folder Tree + Document List */}
                <div className="flex flex-col gap-5 md:flex-row md:items-start">
                    {/* Left Folder Tree Card */}
                    <aside className="flex shrink-0 flex-col justify-between rounded-[14px] border border-border bg-card p-3 md:min-h-[480px] md:w-60">
                        <div>
                            <p className="px-2.5 pt-1 pb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                Folder
                            </p>

                            <button
                                type="button"
                                onClick={() => applyFilter({ folder: 'all' })}
                                className={cn(
                                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-[13px] transition-colors',
                                    filters.folder === 'all'
                                        ? 'bg-[#E4F3EC]/80 font-semibold text-primary dark:bg-primary/20 dark:text-emerald-300'
                                        : 'font-medium text-foreground/85 hover:bg-sidebar/70',
                                )}
                            >
                                <span className="flex min-w-0 items-center gap-2">
                                    <FolderIcon
                                        className={cn(
                                            'size-4 shrink-0',
                                            filters.folder === 'all'
                                                ? 'text-primary dark:text-emerald-300'
                                                : 'text-muted-foreground',
                                        )}
                                    />
                                    <span className="truncate">
                                        Semua dokumen
                                    </span>
                                </span>

                                <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">
                                    {totalDocumentsCount}
                                </span>
                            </button>

                            <div className="mt-1">
                                <FolderTreeBranch
                                    nodes={folderTree}
                                    selectedFolderId={filters.folder}
                                    onSelectFolder={(folderId) =>
                                        applyFilter({ folder: folderId })
                                    }
                                />
                            </div>
                        </div>

                        {isAdmin && (
                            <div className="mt-4 border-t border-border pt-2.5">
                                <Link
                                    href="/admin/trash"
                                    className="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-sidebar/70 hover:text-foreground"
                                >
                                    <Trash2 className="size-4 shrink-0" />
                                    <span>Trash</span>
                                </Link>
                            </div>
                        )}
                    </aside>

                    {/* Right Document Area */}
                    <div className="min-w-0 flex-1 space-y-4">
                        {/* Filter Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <FilterPillDropdown
                                    label="Status"
                                    allLabel="Semua status"
                                    value={filters.status}
                                    options={STATUS_OPTIONS}
                                    onChange={(status) =>
                                        applyFilter({ status })
                                    }
                                />

                                <FilterPillDropdown
                                    label="Tag"
                                    allLabel="Semua tag"
                                    value={filters.tag}
                                    options={tagOptions}
                                    onChange={(tag) => applyFilter({ tag })}
                                />

                                <FilterPillDropdown
                                    label="Pemilik"
                                    allLabel="Semua pemilik"
                                    value={filters.owner}
                                    options={ownerOptions}
                                    onChange={(owner) => applyFilter({ owner })}
                                />

                                <FilterPillDropdown
                                    label="Tanggal"
                                    allLabel="Semua waktu"
                                    value={filters.range}
                                    options={RANGE_OPTIONS}
                                    onChange={(range) => applyFilter({ range })}
                                />
                            </div>

                            <p className="text-[12.5px] font-medium text-muted-foreground tabular-nums">
                                {documents.length} dokumen
                            </p>
                        </div>

                        {/* Document List Card */}
                        <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                            {documents.length > 0 ? (
                                documents.map((doc) => {
                                    const badge = getStatusBadge(doc.status);

                                    return (
                                        <div
                                            key={doc.id}
                                            onClick={() => openDetail(doc)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (
                                                    e.key === 'Enter' ||
                                                    e.key === ' '
                                                ) {
                                                    e.preventDefault();
                                                    openDetail(doc);
                                                }
                                            }}
                                            data-test={`document-row-${doc.id}`}
                                            className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-sidebar/40 focus-visible:bg-sidebar/40 focus-visible:outline-none sm:px-5"
                                        >
                                            <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                                <span
                                                    className={cn(
                                                        'flex size-10 shrink-0 items-center justify-center rounded-[10px]',
                                                        doc.status ===
                                                            'rejected'
                                                            ? 'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300'
                                                            : 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300',
                                                    )}
                                                >
                                                    <FileText className="size-4.5" />
                                                </span>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="truncate text-[14px] font-semibold text-foreground">
                                                            {doc.title}
                                                        </p>
                                                        <span className="text-[12.5px] text-muted-foreground">
                                                            {doc.version}
                                                        </span>
                                                        {doc.hasOcr && (
                                                            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#E4F3EC] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                                                <ScanText className="size-3" />
                                                                OCR
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                                        {doc.documentNumber} ·{' '}
                                                        {doc.ownerName} ·{' '}
                                                        {doc.dateLabel}
                                                    </p>
                                                </div>
                                            </div>

                                            <div
                                                className="flex shrink-0 items-center gap-3 sm:gap-4"
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                {doc.tags.length > 0 && (
                                                    <span className="hidden max-w-[160px] truncate text-[12px] text-muted-foreground md:inline">
                                                        {doc.tags
                                                            .map(
                                                                (t) =>
                                                                    `#${t.name}`,
                                                            )
                                                            .join(' ')}
                                                    </span>
                                                )}

                                                <span
                                                    className={cn(
                                                        'inline-flex items-center justify-center rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap',
                                                        badge.className,
                                                    )}
                                                >
                                                    {badge.label}
                                                </span>

                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <button
                                                            type="button"
                                                            aria-label={`Aksi untuk ${doc.title}`}
                                                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-sidebar hover:text-foreground"
                                                        >
                                                            <MoreHorizontal className="size-4" />
                                                        </button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent
                                                        align="end"
                                                        className="w-44 rounded-[10px]"
                                                    >
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                openDetail(doc)
                                                            }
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
                                                                <a
                                                                    href={`/dokumen/${doc.id}/unduh`}
                                                                >
                                                                    <Download className="size-3.5" />
                                                                    Unduh file
                                                                </a>
                                                            </DropdownMenuItem>
                                                        )}

                                                        {(doc.status ===
                                                            'draft' ||
                                                            doc.status ===
                                                                'rejected') && (
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    handleSubmitReview(
                                                                        doc,
                                                                    )
                                                                }
                                                                className="cursor-pointer gap-2 text-[13px]"
                                                            >
                                                                <Send className="size-3.5" />
                                                                Ajukan review
                                                            </DropdownMenuItem>
                                                        )}

                                                        <DropdownMenuSeparator />

                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                handleDeleteDocument(
                                                                    doc,
                                                                )
                                                            }
                                                            variant="destructive"
                                                            className="cursor-pointer gap-2 text-[13px]"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                            Hapus ke Trash
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                                    Belum ada dokumen yang sesuai dengan filter.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDeleteDialog
                open={pendingDeleteDoc !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setPendingDeleteDoc(null);
                    }
                }}
                description={`Apakah Anda yakin ingin menghapus dokumen "${pendingDeleteDoc?.title ?? ''}"? Tindakan ini tidak dapat dikembalikan dari daftar dokumen.`}
                confirmLabel="Ya, Hapus"
                isProcessing={isDeleting}
                onConfirm={confirmDeleteDocument}
            />
        </>
    );
}
