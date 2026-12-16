import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Download,
    FileText,
    History,
    Send,
    Trash2,
    Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DocumentAiChat } from '@/components/document-ai-chat';
import { DocumentPreviewCard } from '@/components/document-preview-card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { OcrLanguageOption } from '@/lib/document-ocr';
import { cn } from '@/lib/utils';
import type { DocumentDetail } from '@/types';

type DocumentShowPageProps = {
    document: DocumentDetail;
};

function getStatusBadge(status: DocumentDetail['status']): {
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

function normalizeLanguage(lang: string | null | undefined): OcrLanguageOption {
    if (lang === 'ind' || lang === 'eng' || lang === 'ind+eng') {
        return lang;
    }

    return 'ind+eng';
}

export default function DocumentShow({ document }: DocumentShowPageProps) {
    const badge = getStatusBadge(document.status);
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

    const savedOcrText = activeFile?.ocrText ?? '';

    const [ocrText, setOcrText] = useState(savedOcrText);
    const [ocrLanguage, setOcrLanguage] = useState<OcrLanguageOption>(
        normalizeLanguage(activeFile?.ocrLanguage),
    );
    const [detectedPageCount, setDetectedPageCount] = useState<number | null>(
        activeFile?.pageCount ?? null,
    );
    const [savingOcr, setSavingOcr] = useState(false);

    useEffect(() => {
        setOcrText(activeFile?.ocrText ?? '');
        setOcrLanguage(normalizeLanguage(activeFile?.ocrLanguage));
        setDetectedPageCount(activeFile?.pageCount ?? null);
    }, [
        activeFile?.versionId,
        activeFile?.ocrText,
        activeFile?.ocrLanguage,
        activeFile?.pageCount,
    ]);

    const hasUnsavedOcr =
        isViewingCurrent && ocrText.trim() !== savedOcrText.trim();

    const persistOcr = (payload: {
        text: string;
        language: OcrLanguageOption;
        pageCount: number | null;
    }) => {
        setSavingOcr(true);
        router.patch(
            `/dokumen/${document.id}/ocr`,
            {
                ocr_text: payload.text,
                ocr_language: payload.language,
                page_count: payload.pageCount,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Hasil teks OCR berhasil disimpan.');
                },
                onError: () => {
                    toast.error('Gagal menyimpan hasil teks OCR.');
                },
                onFinish: () => {
                    setSavingOcr(false);
                },
            },
        );
    };

    const handleSubmitReview = () => {
        router.post(
            `/dokumen/${document.id}/ajukan-review`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Dokumen "${document.title}" diajukan untuk review.`,
                    );
                },
            },
        );
    };

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = () => {
        setDeleteDialogOpen(true);
    };

    const confirmDelete = () => {
        setIsDeleting(true);
        router.delete(`/dokumen/${document.id}`, {
            onSuccess: () => {
                toast.success(
                    `Dokumen "${document.title}" dipindahkan ke Trash.`,
                );
                router.visit(`/dokumen?folder=${document.folderId}`);
            },
            onFinish: () => {
                setIsDeleting(false);
                setDeleteDialogOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={document.title} />

            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-muted-foreground">
                            <Link
                                href={`/dokumen?folder=${document.folderId}`}
                                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                            >
                                <ChevronLeft className="size-3.5" />
                                <span>Dokumen</span>
                            </Link>
                            {document.breadcrumbs.map((crumb) => (
                                <span
                                    key={crumb.id}
                                    className="inline-flex items-center gap-1"
                                >
                                    <ChevronRight className="size-3.5" />
                                    <Link
                                        href={`/dokumen?folder=${crumb.id}`}
                                        className="transition-colors hover:text-foreground"
                                    >
                                        {crumb.name}
                                    </Link>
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
                                className={cn(
                                    'inline-flex h-9.5 items-center gap-2 rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors',
                                    document.status === 'draft' ||
                                        document.status === 'rejected'
                                        ? 'border border-border bg-card text-foreground hover:bg-sidebar'
                                        : 'bg-primary text-primary-foreground hover:bg-primary/90',
                                )}
                            >
                                <Download className="size-4" />
                                <span>Download</span>
                            </a>
                        )}

                        {(document.status === 'draft' ||
                            document.status === 'rejected') && (
                            <Link
                                href={`/dokumen/${document.id}/revisi`}
                                data-test="upload-revision-button"
                                className={cn(
                                    'inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors',
                                    document.status === 'rejected'
                                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                        : 'border border-border bg-card text-foreground hover:bg-sidebar',
                                )}
                            >
                                <Upload className="size-3.5" />
                                <span>Upload Revisi</span>
                            </Link>
                        )}

                        {document.status === 'draft' && (
                            <button
                                type="button"
                                onClick={handleSubmitReview}
                                className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-[9px] bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                            >
                                <Send className="size-3.5" />
                                <span>Ajukan Review</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleDelete}
                            aria-label="Hapus dokumen ke Trash"
                            className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-[9px] border border-border bg-card px-3 text-[13px] font-semibold text-muted-foreground transition-colors hover:border-[#FDE8E8] hover:bg-[#FDE8E8] hover:text-[#C83232]"
                        >
                            <Trash2 className="size-4" />
                            <span className="hidden sm:inline">Hapus</span>
                        </button>
                    </div>
                </div>

                {/* Rejection Reason Notice */}
                {document.status === 'rejected' && document.latestRejection && (
                    <div
                        data-test="rejection-reason-banner"
                        className="flex items-start gap-3 rounded-[12px] border border-[#F5C2C2] bg-[#FEF2F2] px-4 py-3.5 dark:border-red-900/50 dark:bg-red-950/30"
                    >
                        <AlertCircle className="mt-0.5 size-4.5 shrink-0 text-[#C83232] dark:text-red-400" />
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[13px] font-bold text-[#991B1B] dark:text-red-300">
                                    Ditolak oleh{' '}
                                    {document.latestRejection.reviewerName}
                                </p>
                                <span className="text-[11.5px] text-[#B91C1C]/80 dark:text-red-400/80">
                                    {document.latestRejection.reviewedAtLabel}
                                </span>
                            </div>
                            <p className="mt-1 text-[13px] leading-relaxed whitespace-pre-line text-[#7F1D1D] dark:text-red-200">
                                {document.latestRejection.notes}
                            </p>
                        </div>
                    </div>
                )}

                {/* 2-Column Layout matching design screenshot */}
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
                                                data-test="version-switcher-trigger"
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
                                initialPageCount={detectedPageCount}
                                downloadUrl={activeFile.downloadUrl}
                                ocrText={ocrText}
                                ocrLanguage={ocrLanguage}
                                editableOcr={isViewingCurrent}
                                savingOcr={savingOcr}
                                hasUnsavedOcr={hasUnsavedOcr}
                                onOcrLanguageChange={setOcrLanguage}
                                onOcrTextChange={setOcrText}
                                onPageCountDetected={setDetectedPageCount}
                                onOcrComplete={({
                                    text,
                                    pageCount,
                                    language,
                                }) => {
                                    setOcrText(text);
                                    setDetectedPageCount(pageCount);
                                    persistOcr({
                                        text,
                                        language,
                                        pageCount,
                                    });
                                }}
                                onSaveOcr={() =>
                                    persistOcr({
                                        text: ocrText,
                                        language: ocrLanguage,
                                        pageCount: detectedPageCount,
                                    })
                                }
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

                    {/* Right Column: Informasi Card (matching design) */}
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

                        <DocumentAiChat
                            documentId={document.id}
                            versionId={activeFile?.versionId ?? null}
                            versionLabel={
                                activeVersion?.label ?? document.version
                            }
                            hasSavedOcr={savedOcrText.trim().length > 0}
                        />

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

            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setDeleteDialogOpen(false);
                    }
                }}
                description={`Apakah Anda yakin ingin menghapus dokumen "${document.title}"? Tindakan ini tidak dapat dikembalikan dari halaman dokumen.`}
                confirmLabel="Ya, Hapus"
                isProcessing={isDeleting}
                onConfirm={confirmDelete}
            />
        </>
    );
}
