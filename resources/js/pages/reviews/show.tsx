import { Head, Link, useForm } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Download,
    FileText,
    History,
    RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DocumentPreviewCard } from '@/components/document-preview-card';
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
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import type { OcrLanguageOption } from '@/lib/document-ocr';
import { cn } from '@/lib/utils';
import type { DocumentDetail } from '@/types';

type ReviewShowPageProps = {
    document: DocumentDetail;
};

type DocumentStatus = DocumentDetail['status'];

const STATUS_OPTIONS: Array<{
    value: DocumentStatus;
    label: string;
    pillClass: string;
}> = [
    {
        value: 'draft',
        label: 'Draft',
        pillClass:
            'bg-[#EEF2F0] text-[#606C66] dark:bg-muted dark:text-muted-foreground',
    },
    {
        value: 'pending_review',
        label: 'Pending Review',
        pillClass:
            'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300',
    },
    {
        value: 'approved',
        label: 'Approved',
        pillClass:
            'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300',
    },
    {
        value: 'rejected',
        label: 'Rejected',
        pillClass:
            'bg-[#FDE8E8] text-[#C83232] dark:bg-red-950/50 dark:text-red-300',
    },
];

function getStatusBadge(status: DocumentStatus): {
    label: string;
    className: string;
} {
    const found = STATUS_OPTIONS.find((opt) => opt.value === status);

    return {
        label: found?.label ?? 'Draft',
        className:
            found?.pillClass ??
            'bg-[#EEF2F0] text-[#606C66] dark:bg-muted dark:text-muted-foreground',
    };
}

function normalizeLanguage(lang: string | null | undefined): OcrLanguageOption {
    if (lang === 'ind' || lang === 'eng' || lang === 'ind+eng') {
        return lang;
    }

    return 'ind+eng';
}

function StatusChangeModal({
    document,
    open,
    onOpenChange,
}: {
    document: DocumentDetail;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm<{
        decision: DocumentStatus;
        notes: string;
    }>({
        decision:
            document.status === 'pending_review' ? 'approved' : document.status,
        notes: '',
    });

    useEffect(() => {
        if (open) {
            form.setData({
                decision:
                    document.status === 'pending_review'
                        ? 'approved'
                        : document.status,
                notes: '',
            });
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, document.id, document.status]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post(`/antrian-review/${document.id}/keputusan`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Status dokumen berhasil diperbarui.');
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-0 overflow-hidden rounded-[16px] p-6 sm:max-w-[460px]">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-[19px] font-bold tracking-[-0.01em] text-foreground">
                        Ubah status dokumen
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-[12.5px] text-muted-foreground">
                        Keputusan Reviewer. Perubahan dicatat di Audit Log.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="space-y-2.5">
                        {STATUS_OPTIONS.map((option) => {
                            const selected =
                                form.data.decision === option.value;
                            const isCurrent = document.status === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() =>
                                        form.setData('decision', option.value)
                                    }
                                    aria-pressed={selected}
                                    className={cn(
                                        'flex w-full cursor-pointer items-center justify-between gap-3 rounded-[11px] border px-3.5 py-2.5 text-left transition-colors',
                                        selected
                                            ? 'border-primary bg-[#F2F7F4] dark:bg-primary/10'
                                            : 'border-border bg-card hover:bg-sidebar/40',
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        <span
                                            className={cn(
                                                'flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors',
                                                selected
                                                    ? 'border-primary'
                                                    : 'border-muted-foreground/40',
                                            )}
                                        >
                                            {selected && (
                                                <span className="size-2.5 rounded-full bg-primary" />
                                            )}
                                        </span>

                                        <span
                                            className={cn(
                                                'inline-flex items-center rounded-[6px] px-2.5 py-0.5 text-[12px] font-semibold',
                                                option.pillClass,
                                            )}
                                        >
                                            {option.label}
                                        </span>

                                        {isCurrent && (
                                            <span className="text-[11.5px] text-muted-foreground">
                                                status saat ini
                                            </span>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <Label
                                htmlFor="status-change-notes"
                                className="text-[12.5px] font-semibold text-foreground"
                            >
                                Alasan perubahan
                            </Label>
                            <span className="text-[11.5px] font-medium text-[#C83232] dark:text-red-400">
                                Wajib diisi
                            </span>
                        </div>
                        <textarea
                            id="status-change-notes"
                            rows={3}
                            required
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="Jelaskan alasan keputusan atau perubahan status..."
                            className="mt-2 w-full rounded-[10px] border border-input bg-background px-3.5 py-2.5 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                        />
                        {form.errors.notes && (
                            <p className="mt-1 text-xs text-destructive">
                                {form.errors.notes}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={
                                form.processing || !form.data.notes.trim()
                            }
                            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {form.processing
                                ? 'Menyimpan...'
                                : 'Simpan perubahan'}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function ReviewShow({ document }: ReviewShowPageProps) {
    const badge = getStatusBadge(document.status);
    const [statusModalOpen, setStatusModalOpen] = useState(false);

    const currentVersionId =
        document.file?.versionId ?? document.versions[0]?.id ?? null;
    const [selectedVersionId, setSelectedVersionId] = useState<number | null>(
        currentVersionId,
    );

    useEffect(() => {
        setSelectedVersionId(currentVersionId);
    }, [currentVersionId]);

    const activeVersion =
        document.versions.find((v) => v.id === selectedVersionId) ?? null;

    const activeFile = activeVersion
        ? {
              versionId: activeVersion.id,
              name: activeVersion.fileName,
              size: activeVersion.fileSize,
              mimeType: activeVersion.mimeType,
              pageCount: activeVersion.pageCount,
              exists: activeVersion.exists,
              previewUrl: activeVersion.previewUrl,
              downloadUrl: activeVersion.downloadUrl,
              ocrText: activeVersion.ocrText,
              ocrStatus: activeVersion.ocrStatus,
              ocrLanguage: activeVersion.ocrLanguage,
          }
        : document.file;

    const isViewingCurrent =
        activeVersion === null ||
        activeVersion.isCurrent ||
        activeVersion.id === currentVersionId;

    return (
        <>
            <Head title={`Review - ${document.title}`} />

            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-muted-foreground">
                            <Link
                                href="/antrian-review"
                                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                            >
                                <ChevronLeft className="size-3.5" />
                                <span>Antrian Review</span>
                            </Link>
                            {document.breadcrumbs.map((crumb) => (
                                <span
                                    key={crumb.id}
                                    className="inline-flex items-center gap-1"
                                >
                                    <ChevronRight className="size-3.5" />
                                    <span>{crumb.name}</span>
                                </span>
                            ))}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                            <h1 className="truncate text-[22px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[25px]">
                                {document.title}
                            </h1>
                            <span className="text-[13px] font-medium text-muted-foreground">
                                {document.version}
                            </span>
                            <span
                                className={cn(
                                    'inline-flex items-center rounded-[7px] px-2.5 py-0.5 text-[11.5px] font-semibold',
                                    badge.className,
                                )}
                            >
                                {badge.label}
                            </span>
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                        {activeFile?.downloadUrl && (
                            <a
                                href={activeFile.downloadUrl}
                                className="inline-flex h-9.5 items-center gap-2 rounded-[9px] border border-border bg-card px-3.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                            >
                                <Download className="size-4 text-muted-foreground" />
                                <span>Download</span>
                            </a>
                        )}

                        <button
                            type="button"
                            onClick={() => setStatusModalOpen(true)}
                            data-test="open-status-modal-button"
                            className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            <RefreshCw className="size-3.5" />
                            <span>Ubah Status</span>
                        </button>
                    </div>
                </div>

                {/* 2-Column Layout matching Document Show */}
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                    {/* Left Column: Version Switcher + PDF.js Preview & OCR Result Card */}
                    <div className="min-w-0 flex-1 space-y-3">
                        {document.versions.length > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-4 py-2.5">
                                <div className="flex items-center gap-2.5">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                data-test="review-version-switcher"
                                                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-border bg-sidebar/50 px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-sidebar"
                                            >
                                                <span>
                                                    {activeVersion?.label ??
                                                        document.version}
                                                    {isViewingCurrent
                                                        ? ' · terbaru'
                                                        : ''}
                                                </span>
                                                <ChevronDown className="size-3.5 text-muted-foreground" />
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align="start"
                                            className="w-64 rounded-[10px]"
                                        >
                                            {document.versions.map((ver) => (
                                                <DropdownMenuItem
                                                    key={ver.id}
                                                    onClick={() =>
                                                        setSelectedVersionId(
                                                            ver.id,
                                                        )
                                                    }
                                                    className="cursor-pointer justify-between gap-2 text-[12.5px]"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-foreground">
                                                            {ver.label}
                                                            {ver.isCurrent
                                                                ? ' · terbaru'
                                                                : ''}
                                                        </p>
                                                        <p className="truncate text-[11px] text-muted-foreground">
                                                            {ver.uploadedByName}{' '}
                                                            ·{' '}
                                                            {ver.createdAtLabel}
                                                        </p>
                                                    </div>
                                                    {ver.id ===
                                                        activeFile?.versionId && (
                                                        <Check className="size-3.5 shrink-0 text-primary" />
                                                    )}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>

                                    {!isViewingCurrent && (
                                        <span className="text-[12px] font-medium text-amber-700 dark:text-amber-300">
                                            Menampilkan versi lama untuk
                                            perbandingan
                                        </span>
                                    )}
                                </div>

                                {!isViewingCurrent && currentVersionId && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedVersionId(
                                                currentVersionId,
                                            )
                                        }
                                        className="cursor-pointer text-[12px] font-semibold text-primary hover:underline"
                                    >
                                        Kembali ke terbaru
                                    </button>
                                )}
                            </div>
                        )}

                        {activeFile && activeFile.exists ? (
                            <DocumentPreviewCard
                                key={activeFile.versionId}
                                source={activeFile.previewUrl}
                                fileName={activeFile.name}
                                fileSize={activeFile.size}
                                mimeType={activeFile.mimeType}
                                initialPageCount={activeFile.pageCount}
                                downloadUrl={activeFile.downloadUrl}
                                ocrText={activeFile.ocrText ?? ''}
                                ocrLanguage={normalizeLanguage(
                                    activeFile.ocrLanguage,
                                )}
                            />
                        ) : (
                            <div className="rounded-[14px] border border-border bg-card p-5">
                                <div className="flex min-h-[380px] flex-col items-center justify-center rounded-[12px] bg-[#EEF5F1] p-8 text-center dark:bg-primary/10">
                                    <div className="max-w-sm rounded-[10px] bg-white p-7 shadow-[0_8px_24px_rgba(16,42,30,0.08)] dark:bg-card">
                                        <span className="mx-auto flex size-12 items-center justify-center rounded-[12px] bg-[#E4F3EC] text-[#1A7A58]">
                                            <FileText className="size-6" />
                                        </span>
                                        <p className="mt-4 text-[14px] font-semibold text-foreground">
                                            Belum ada file terlampir
                                        </p>
                                        <p className="mt-1 text-[12.5px] text-muted-foreground">
                                            Dokumen ini dibuat tanpa lampiran
                                            file sehingga pratinjau tidak
                                            tersedia.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Column: Informasi Card */}
                    <div className="w-full shrink-0 space-y-4 lg:w-[320px]">
                        <div className="rounded-[14px] border border-border bg-card p-5 sm:p-6">
                            <h2 className="text-[16px] font-bold tracking-[-0.01em] text-foreground">
                                Informasi
                            </h2>

                            <dl className="mt-5 grid grid-cols-[96px_1fr] gap-x-4 gap-y-3.5 text-[13px]">
                                <dt className="text-muted-foreground">Nomor</dt>
                                <dd className="font-semibold text-foreground">
                                    {document.documentNumber}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Folder
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {document.folderPath}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Pemilik
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {document.ownerName}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Dibuat
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {document.createdAtLabel}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Diperbarui
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {document.updatedAtLabel}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Hak akses
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {document.accessLabel}
                                </dd>

                                <dt className="text-muted-foreground">Tag</dt>
                                <dd className="font-semibold text-foreground">
                                    {document.tags.length > 0 ? (
                                        <span className="flex flex-wrap gap-x-2 gap-y-1">
                                            {document.tags.map((tag) => (
                                                <span key={tag.id}>
                                                    #{tag.name}
                                                </span>
                                            ))}
                                        </span>
                                    ) : (
                                        <span className="font-normal text-muted-foreground">
                                            —
                                        </span>
                                    )}
                                </dd>
                            </dl>
                        </div>

                        {document.versions.length > 0 && (
                            <div className="rounded-[14px] border border-border bg-card p-5">
                                <div className="flex items-center justify-between">
                                    <h2 className="flex items-center gap-1.5 text-[14px] font-bold text-foreground">
                                        <History className="size-4 text-primary" />
                                        Riwayat Versi
                                    </h2>
                                    <span className="text-[11.5px] text-muted-foreground">
                                        {document.versions.length} versi
                                    </span>
                                </div>

                                <div className="mt-3 space-y-2">
                                    {document.versions.map((ver) => {
                                        const isSelected =
                                            ver.id === activeFile?.versionId;

                                        return (
                                            <div
                                                key={ver.id}
                                                onClick={() =>
                                                    setSelectedVersionId(ver.id)
                                                }
                                                role="button"
                                                tabIndex={0}
                                                onKeyDown={(e) => {
                                                    if (
                                                        e.key === 'Enter' ||
                                                        e.key === ' '
                                                    ) {
                                                        e.preventDefault();
                                                        setSelectedVersionId(
                                                            ver.id,
                                                        );
                                                    }
                                                }}
                                                className={cn(
                                                    'flex cursor-pointer items-start justify-between gap-2 rounded-[10px] border px-3 py-2.5 transition-colors',
                                                    isSelected
                                                        ? 'border-primary bg-[#F2F7F4] dark:bg-primary/10'
                                                        : 'border-border bg-sidebar/30 hover:bg-sidebar/60',
                                                )}
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[12.5px] font-bold text-foreground">
                                                            {ver.label}
                                                        </span>
                                                        {ver.isCurrent && (
                                                            <span className="rounded-[5px] bg-[#E4F3EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                                                Terbaru
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {ver.uploadedByName} ·{' '}
                                                        {ver.createdAtLabel}
                                                    </p>
                                                    {ver.changeNotes && (
                                                        <p className="mt-1 line-clamp-2 text-[11.5px] text-foreground/80">
                                                            {ver.changeNotes}
                                                        </p>
                                                    )}
                                                </div>

                                                {ver.downloadUrl && (
                                                    <a
                                                        href={ver.downloadUrl}
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                        aria-label={`Unduh ${ver.label}`}
                                                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-white hover:text-foreground dark:hover:bg-card"
                                                    >
                                                        <Download className="size-3.5" />
                                                    </a>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {document.description && (
                            <div className="rounded-[14px] border border-border bg-card p-5">
                                <h2 className="text-[14px] font-bold text-foreground">
                                    Deskripsi
                                </h2>
                                <p className="mt-2.5 text-[13px] leading-relaxed whitespace-pre-line text-muted-foreground">
                                    {document.description}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <StatusChangeModal
                document={document}
                open={statusModalOpen}
                onOpenChange={setStatusModalOpen}
            />
        </>
    );
}
