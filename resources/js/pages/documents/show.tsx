import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Download,
    FileText,
    Send,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DocumentPreviewCard } from '@/components/document-preview-card';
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
    const savedOcrText = document.file?.ocrText ?? '';

    const [ocrText, setOcrText] = useState(savedOcrText);
    const [ocrLanguage, setOcrLanguage] = useState<OcrLanguageOption>(
        normalizeLanguage(document.file?.ocrLanguage),
    );
    const [detectedPageCount, setDetectedPageCount] = useState<number | null>(
        document.file?.pageCount ?? null,
    );
    const [savingOcr, setSavingOcr] = useState(false);

    const hasUnsavedOcr = ocrText.trim() !== savedOcrText.trim();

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

    const handleDelete = () => {
        router.delete(`/dokumen/${document.id}`, {
            onSuccess: () => {
                toast.success(
                    `Dokumen "${document.title}" dipindahkan ke Trash.`,
                );
                router.visit(`/dokumen?folder=${document.folderId}`);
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
                        {document.file?.downloadUrl && (
                            <a
                                href={document.file.downloadUrl}
                                className="inline-flex h-9.5 items-center gap-2 rounded-[9px] bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                            >
                                <Download className="size-4" />
                                <span>Unduh</span>
                            </a>
                        )}

                        {(document.status === 'draft' ||
                            document.status === 'rejected') && (
                            <button
                                type="button"
                                onClick={handleSubmitReview}
                                className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-[9px] border border-border bg-card px-3.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar"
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

                {/* 2-Column Layout matching design screenshot */}
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                    {/* Left Column: PDF.js Preview & OCR Result Card */}
                    <div className="min-w-0 flex-1">
                        {document.file && document.file.exists ? (
                            <DocumentPreviewCard
                                source={document.file.previewUrl}
                                fileName={document.file.name}
                                fileSize={document.file.size}
                                mimeType={document.file.mimeType}
                                initialPageCount={detectedPageCount}
                                downloadUrl={document.file.downloadUrl}
                                ocrText={ocrText}
                                ocrLanguage={ocrLanguage}
                                editableOcr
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
        </>
    );
}
