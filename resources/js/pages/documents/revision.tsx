import { Head, Link, useForm } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    FileText,
    Upload,
    X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { DocumentPreviewCard } from '@/components/document-preview-card';
import { Label } from '@/components/ui/label';
import { formatFileSizeId, type OcrLanguageOption } from '@/lib/document-ocr';
import { cn } from '@/lib/utils';
import type { DocumentBreadcrumb } from '@/types';

type RevisionPageProps = {
    document: {
        id: number;
        documentNumber: string;
        title: string;
        status: 'draft' | 'pending_review' | 'approved' | 'rejected';
        currentVersion: string;
        nextVersion: string;
        folderId: number;
        folderPath: string;
        breadcrumbs: DocumentBreadcrumb[];
        ownerName: string;
    };
};

export default function DocumentRevision({ document }: RevisionPageProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const form = useForm<{
        change_notes: string;
        submit_action: 'draft' | 'submit_review';
        file: File | null;
        ocr_text: string;
        ocr_language: OcrLanguageOption;
        page_count: number | null;
    }>({
        change_notes: '',
        submit_action: 'submit_review',
        file: null,
        ocr_text: '',
        ocr_language: 'ind+eng',
        page_count: null,
    });

    const handleFileSelect = (file: File | null) => {
        if (!file) {
            return;
        }

        setSelectedFile(file);
        form.setData((prev) => ({
            ...prev,
            ocr_text: '',
            page_count: null,
        }));
    };

    const handleRemoveFile = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        setSelectedFile(null);
        form.setData((prev) => ({
            ...prev,
            ocr_text: '',
            page_count: null,
        }));
    };

    const handleSubmit = (action: 'draft' | 'submit_review') => {
        form.transform((data) => ({
            ...data,
            file: selectedFile,
            submit_action: action,
        }));

        form.post(`/dokumen/${document.id}/revisi`, {
            forceFormData: true,
            onSuccess: () => {
                toast.success(
                    action === 'submit_review'
                        ? `Revisi ${document.nextVersion} disimpan dan diajukan untuk review.`
                        : `Revisi ${document.nextVersion} disimpan sebagai Draft.`,
                );
            },
        });
    };

    return (
        <>
            <Head title={`Upload Revisi - ${document.title}`} />

            <div className="space-y-5 lg:flex lg:h-[calc(100dvh-9rem)] lg:flex-col lg:space-y-4 lg:overflow-hidden">
                {/* Header */}
                <div className="shrink-0">
                    <div className="flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-muted-foreground">
                        <Link
                            href={`/dokumen/${document.id}`}
                            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        >
                            <ChevronLeft className="size-3.5" />
                            <span>{document.title}</span>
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
                    <h1 className="mt-1 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                        Upload Revisi{' '}
                        <span className="text-[16px] font-semibold text-primary">
                            {document.nextVersion}
                        </span>
                    </h1>
                </div>

                {/* 2-Column Layout */}
                <div className="flex flex-col gap-5 lg:min-h-0 lg:flex-1 lg:flex-row lg:items-stretch">
                    {/* Left Form & Preview Column */}
                    <div className="min-w-0 flex-1 space-y-5 lg:h-full lg:overflow-y-auto lg:pr-2">
                        <div className="space-y-5 rounded-[14px] border border-border bg-card p-5 sm:p-6">
                            {/* Dokumen Target Info */}
                            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-primary/20 bg-[#F2F7F4] px-4 py-3 dark:border-primary/30 dark:bg-primary/10">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-white text-primary shadow-xs dark:bg-card dark:text-emerald-300">
                                        <FileText className="size-4.5" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-[14px] font-semibold text-foreground">
                                            {document.title}
                                        </p>
                                        <p className="text-[11.5px] text-muted-foreground">
                                            {document.documentNumber} ·{' '}
                                            {document.folderPath}
                                        </p>
                                    </div>
                                </div>

                                <span className="hidden shrink-0 rounded-[6px] bg-white px-2.5 py-1 text-[11px] font-semibold text-primary shadow-xs sm:inline-flex dark:bg-card dark:text-emerald-300">
                                    {document.currentVersion} →{' '}
                                    {document.nextVersion}
                                </span>
                            </div>

                            {/* Drag & Drop File Upload */}
                            <div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                                    onChange={(e) =>
                                        handleFileSelect(
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                    className="sr-only"
                                />

                                {!selectedFile ? (
                                    <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                fileInputRef.current?.click();
                                            }
                                        }}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setIsDragging(true);
                                        }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            setIsDragging(false);
                                            const dropped =
                                                e.dataTransfer.files?.[0] ??
                                                null;
                                            handleFileSelect(dropped);
                                        }}
                                        className={cn(
                                            'flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed px-5 py-9 text-center transition-colors',
                                            isDragging
                                                ? 'border-primary bg-[#E4F3EC]/50 dark:bg-primary/10'
                                                : 'border-[#B9CBC2] bg-[#FAFDFB] hover:border-primary/60 dark:border-border dark:bg-background',
                                        )}
                                    >
                                        <span className="flex size-12 items-center justify-center rounded-[12px] bg-[#E4F3EC] text-primary dark:bg-primary/20 dark:text-emerald-300">
                                            <Upload className="size-5.5" />
                                        </span>

                                        <p className="mt-3.5 text-[14px] font-semibold text-foreground">
                                            Tarik file revisi ke sini, atau{' '}
                                            <span className="text-primary underline underline-offset-2">
                                                pilih file
                                            </span>
                                        </p>
                                        <p className="mt-1 text-[12px] text-muted-foreground">
                                            PDF, gambar (PNG, JPG, WEBP), atau
                                            dokumen Office · maks. 50 MB · OCR
                                            otomatis tersedia
                                        </p>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-3 rounded-[12px] border border-primary/30 bg-[#F2F7F4] px-4 py-3 dark:bg-primary/10">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                                <FileText className="size-5" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-[13.5px] font-semibold text-foreground">
                                                    {selectedFile.name}
                                                </p>
                                                <p className="text-[12px] text-muted-foreground">
                                                    {formatFileSizeId(
                                                        selectedFile.size,
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    fileInputRef.current?.click()
                                                }
                                                className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-border bg-white px-2.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-sidebar dark:bg-card"
                                            >
                                                Ganti
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleRemoveFile}
                                                aria-label="Hapus file terpilih"
                                                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-white hover:text-destructive"
                                            >
                                                <X className="size-4" />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {form.errors.file && (
                                    <p className="mt-1.5 text-xs text-destructive">
                                        {form.errors.file}
                                    </p>
                                )}
                            </div>

                            {/* Catatan Perubahan */}
                            <div>
                                <Label
                                    htmlFor="revision-change-notes"
                                    className="text-[12.5px] font-medium text-muted-foreground"
                                >
                                    Catatan perubahan
                                </Label>
                                <textarea
                                    id="revision-change-notes"
                                    rows={3}
                                    value={form.data.change_notes}
                                    onChange={(e) =>
                                        form.setData(
                                            'change_notes',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Jelaskan apa yang diperbarui atau diperbaiki pada revisi ini..."
                                    className="mt-2 w-full rounded-[10px] border border-input bg-background px-3.5 py-2.5 text-[13.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                                />
                                {form.errors.change_notes && (
                                    <p className="mt-1.5 text-xs text-destructive">
                                        {form.errors.change_notes}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Live PDF.js Preview & Tesseract OCR Card */}
                        {selectedFile && (
                            <DocumentPreviewCard
                                source={selectedFile}
                                fileName={selectedFile.name}
                                fileSize={selectedFile.size}
                                mimeType={selectedFile.type}
                                initialPageCount={form.data.page_count}
                                ocrText={form.data.ocr_text}
                                ocrLanguage={form.data.ocr_language}
                                editableOcr
                                compact
                                onOcrLanguageChange={(lang) =>
                                    form.setData('ocr_language', lang)
                                }
                                onOcrTextChange={(text) =>
                                    form.setData('ocr_text', text)
                                }
                                onPageCountDetected={(count) => {
                                    if (form.data.page_count !== count) {
                                        form.setData('page_count', count);
                                    }
                                }}
                                onOcrComplete={({ text, pageCount }) => {
                                    form.setData((prev) => ({
                                        ...prev,
                                        ocr_text: text,
                                        page_count: pageCount,
                                    }));
                                }}
                            />
                        )}
                    </div>

                    {/* Right Info & Actions Column */}
                    <div className="w-full shrink-0 space-y-4 lg:h-full lg:w-[300px] lg:overflow-y-auto lg:pr-1">
                        <div className="rounded-[14px] border border-border bg-card p-5">
                            <h2 className="text-[15px] font-bold text-foreground">
                                Informasi
                            </h2>

                            <dl className="mt-4 grid grid-cols-[96px_1fr] gap-x-3 gap-y-3 text-[13px]">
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
                                    Versi lama
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {document.currentVersion}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Versi baru
                                </dt>
                                <dd className="font-semibold text-primary">
                                    {document.nextVersion}
                                </dd>

                                <dt className="text-muted-foreground">OCR</dt>
                                <dd className="font-semibold text-foreground">
                                    {form.data.ocr_text.trim().length > 0 ? (
                                        <span className="text-[#1A7A58] dark:text-emerald-300">
                                            Teks diekstrak
                                        </span>
                                    ) : (
                                        <span className="font-normal text-muted-foreground">
                                            Belum dijalankan
                                        </span>
                                    )}
                                </dd>
                            </dl>
                        </div>

                        <div className="rounded-[14px] border border-border bg-card p-5">
                            <h2 className="text-[15px] font-bold text-foreground">
                                Setelah diunggah
                            </h2>

                            <ol className="mt-4 space-y-3.5 text-[12.5px] leading-relaxed text-muted-foreground">
                                <li className="flex items-start gap-3">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E4F3EC] text-[11px] font-bold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                        1
                                    </span>
                                    <span>
                                        Revisi tersimpan sebagai versi{' '}
                                        {document.nextVersion} beserta hasil
                                        ekstraksi OCR.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E4F3EC] text-[11px] font-bold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                        2
                                    </span>
                                    <span>
                                        Versi sebelumnya tetap tersimpan di
                                        riwayat dokumen.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E4F3EC] text-[11px] font-bold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                        3
                                    </span>
                                    <span>
                                        Dapat langsung diajukan untuk review
                                        atau disimpan sebagai Draft.
                                    </span>
                                </li>
                            </ol>
                        </div>

                        <div className="space-y-2.5">
                            <button
                                type="button"
                                disabled={form.processing || !selectedFile}
                                onClick={() => handleSubmit('submit_review')}
                                data-test="submit-revision-review-button"
                                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {form.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan & Ajukan Revisi'}
                            </button>

                            <button
                                type="button"
                                disabled={form.processing || !selectedFile}
                                onClick={() => handleSubmit('draft')}
                                data-test="save-revision-draft-button"
                                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                Simpan sebagai Draft
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
