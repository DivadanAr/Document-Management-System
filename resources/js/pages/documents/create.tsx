import { Head, Link, useForm } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    FileText,
    Folder as FolderIcon,
    Upload,
    X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { DocumentPreviewCard } from '@/components/document-preview-card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatFileSizeId, type OcrLanguageOption } from '@/lib/document-ocr';
import { cn } from '@/lib/utils';
import type { DocumentBreadcrumb, DocumentTagBadge } from '@/types';

type UploadDocumentPageProps = {
    folder: {
        id: number;
        name: string;
        path: string;
        breadcrumbs: DocumentBreadcrumb[];
    };
    tags: DocumentTagBadge[];
    previewMeta: {
        documentNumber: string;
        ownerName: string;
    };
};

export default function DocumentCreate({
    folder,
    tags,
    previewMeta,
}: UploadDocumentPageProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const form = useForm<{
        folder_id: number;
        title: string;
        description: string;
        tag_ids: number[];
        inherit_permissions: boolean;
        submit_action: 'draft' | 'submit_review';
        file: File | null;
        ocr_text: string;
        ocr_language: OcrLanguageOption;
        page_count: number | null;
    }>({
        folder_id: folder.id,
        title: '',
        description: '',
        tag_ids: [],
        inherit_permissions: true,
        submit_action: 'submit_review',
        file: null,
        ocr_text: '',
        ocr_language: 'ind+eng',
        page_count: null,
    });

    const toggleTag = (tagId: number) => {
        const exists = form.data.tag_ids.includes(tagId);
        form.setData(
            'tag_ids',
            exists
                ? form.data.tag_ids.filter((id) => id !== tagId)
                : [...form.data.tag_ids, tagId],
        );
    };

    const handleFileSelect = (file: File | null) => {
        if (!file) {
            return;
        }

        const nextTitle = form.data.title.trim()
            ? form.data.title
            : file.name.replace(/\.[^/.]+$/, '');

        setSelectedFile(file);
        form.setData((prev) => ({
            ...prev,
            title: nextTitle,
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

    const handleApplyOcrToDescription = (text: string) => {
        const normalized = text
            .replace(/--- Halaman \d+ ---/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const snippet =
            normalized.length > 600
                ? `${normalized.slice(0, 597).trimEnd()}...`
                : normalized;

        form.setData('description', snippet);
        toast.success('Ringkasan hasil OCR dimasukkan ke deskripsi.');
    };

    const handleSubmit = (action: 'draft' | 'submit_review') => {
        form.transform((data) => ({
            ...data,
            file: selectedFile,
            submit_action: action,
        }));

        form.post('/dokumen', {
            forceFormData: true,
            onSuccess: () => {
                toast.success(
                    action === 'submit_review'
                        ? `Dokumen "${form.data.title}" disimpan dan diajukan untuk review.`
                        : `Dokumen "${form.data.title}" disimpan sebagai Draft.`,
                );
            },
        });
    };

    const selectedTags = tags.filter((tag) =>
        form.data.tag_ids.includes(tag.id),
    );

    return (
        <>
            <Head title={`Upload Dokumen - ${folder.name}`} />

            <div className="space-y-5 lg:flex lg:h-[calc(100dvh-9rem)] lg:flex-col lg:space-y-4 lg:overflow-hidden">
                {/* Header */}
                <div className="shrink-0">
                    <div className="flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-muted-foreground">
                        <Link
                            href={`/dokumen?folder=${folder.id}`}
                            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                        >
                            <ChevronLeft className="size-3.5" />
                            <span>Dokumen</span>
                        </Link>
                        {folder.breadcrumbs.map((crumb) => (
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
                        Upload Dokumen
                    </h1>
                </div>

                {/* 2-Column Layout */}
                <div className="flex flex-col gap-5 lg:min-h-0 lg:flex-1 lg:flex-row lg:items-stretch">
                    {/* Left Form & Preview Column */}
                    <div className="min-w-0 flex-1 space-y-5 lg:h-full lg:overflow-y-auto lg:pr-2">
                        <div className="space-y-5 rounded-[14px] border border-border bg-card p-5 sm:p-6">
                            {/* Folder tujuan (Read-only Info Card) */}
                            <div>
                                <p className="text-[12.5px] font-medium text-muted-foreground">
                                    Folder tujuan
                                </p>
                                <div className="mt-2 flex items-center justify-between gap-3 rounded-[12px] border border-primary/20 bg-[#F2F7F4] px-4 py-3 dark:border-primary/30 dark:bg-primary/10">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-white text-primary shadow-xs dark:bg-card dark:text-emerald-300">
                                            <FolderIcon className="size-4.5" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-[14px] font-semibold text-foreground">
                                                {folder.path}
                                            </p>
                                            <p className="text-[11.5px] text-muted-foreground">
                                                Dokumen akan disimpan langsung
                                                di folder ini
                                            </p>
                                        </div>
                                    </div>

                                    <span className="hidden shrink-0 rounded-[6px] bg-white px-2.5 py-1 text-[11px] font-semibold text-primary shadow-xs sm:inline-flex dark:bg-card dark:text-emerald-300">
                                        Folder aktif
                                    </span>
                                </div>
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
                                    className="hidden"
                                />

                                {!selectedFile ? (
                                    <div
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setIsDragging(true);
                                        }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            setIsDragging(false);
                                            handleFileSelect(
                                                e.dataTransfer.files?.[0] ??
                                                    null,
                                            );
                                        }}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                fileInputRef.current?.click();
                                            }
                                        }}
                                        className={cn(
                                            'flex cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed px-6 py-8 text-center transition-colors',
                                            isDragging
                                                ? 'border-primary bg-[#E4F3EC]/60 dark:bg-primary/15'
                                                : 'border-primary/20 bg-[#F2F7F4]/70 hover:border-primary/40 hover:bg-[#F2F7F4] dark:border-border dark:bg-muted/30',
                                        )}
                                    >
                                        <span className="flex size-10 items-center justify-center rounded-[10px] border border-border bg-white text-primary shadow-xs dark:bg-card dark:text-emerald-300">
                                            <Upload className="size-4.5" />
                                        </span>
                                        <p className="mt-3 text-[13.5px] font-semibold text-foreground">
                                            Seret file ke sini, atau pilih dari
                                            komputer
                                        </p>
                                        <p className="mt-1 text-[12px] text-muted-foreground">
                                            PDF, PNG, JPG, DOCX, XLSX, PPTX ·
                                            maksimum 50 MB · mendukung pratinjau
                                            PDF.js &amp; OCR Tesseract
                                        </p>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-3 rounded-[12px] border border-primary/30 bg-[#F2F7F4] px-4 py-3.5 dark:bg-primary/10">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-white text-primary shadow-xs dark:bg-card">
                                                <FileText className="size-4.5" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-[13.5px] font-semibold text-foreground">
                                                    {selectedFile.name}
                                                </p>
                                                <p className="text-[12px] text-muted-foreground">
                                                    {formatFileSizeId(
                                                        selectedFile.size,
                                                    )}
                                                    {form.data.page_count
                                                        ? ` · ${form.data.page_count} halaman`
                                                        : ''}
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

                            {/* Judul Dokumen */}
                            <div>
                                <Label
                                    htmlFor="upload-doc-title"
                                    className="text-[12.5px] font-medium text-muted-foreground"
                                >
                                    Judul dokumen
                                </Label>
                                <Input
                                    id="upload-doc-title"
                                    value={form.data.title}
                                    onChange={(e) =>
                                        form.setData('title', e.target.value)
                                    }
                                    placeholder="Prosedur Onboarding Karyawan"
                                    required
                                    className="mt-2 h-11 rounded-[10px] text-[13.5px]"
                                />
                                {form.errors.title && (
                                    <p className="mt-1.5 text-xs text-destructive">
                                        {form.errors.title}
                                    </p>
                                )}
                            </div>

                            {/* Deskripsi */}
                            <div>
                                <Label
                                    htmlFor="upload-doc-desc"
                                    className="text-[12.5px] font-medium text-muted-foreground"
                                >
                                    Deskripsi
                                </Label>
                                <textarea
                                    id="upload-doc-desc"
                                    rows={3}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ringkasan isi dokumen (opsional, bisa diisi otomatis dari hasil OCR)"
                                    className="mt-2 w-full rounded-[10px] border border-input bg-background px-3.5 py-2.5 text-[13.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                                />
                            </div>

                            {/* Tag */}
                            {tags.length > 0 && (
                                <div>
                                    <p className="text-[12.5px] font-medium text-muted-foreground">
                                        Tag
                                    </p>
                                    <div className="mt-2.5 flex flex-wrap gap-2">
                                        {tags.map((tag) => {
                                            const selected =
                                                form.data.tag_ids.includes(
                                                    tag.id,
                                                );

                                            return (
                                                <button
                                                    key={tag.id}
                                                    type="button"
                                                    onClick={() =>
                                                        toggleTag(tag.id)
                                                    }
                                                    aria-pressed={selected}
                                                    className={cn(
                                                        'inline-flex h-8.5 cursor-pointer items-center rounded-full px-3.5 text-[12.5px] font-semibold transition-colors',
                                                        selected
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'border border-border bg-card text-foreground hover:bg-sidebar',
                                                    )}
                                                >
                                                    {tag.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Warisi hak akses folder */}
                            <div className="flex items-center justify-between gap-4 rounded-[12px] bg-[#F2F7F4] px-4 py-3.5 dark:bg-primary/10">
                                <div className="min-w-0">
                                    <Label
                                        htmlFor="inherit-permissions"
                                        className="cursor-pointer text-[13.5px] font-semibold text-foreground"
                                    >
                                        Warisi hak akses folder
                                    </Label>
                                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                                        Manajer dan Staff folder {folder.name}{' '}
                                        otomatis punya akses ke dokumen ini.
                                    </p>
                                </div>

                                <button
                                    id="inherit-permissions"
                                    type="button"
                                    role="switch"
                                    aria-checked={form.data.inherit_permissions}
                                    onClick={() =>
                                        form.setData(
                                            'inherit_permissions',
                                            !form.data.inherit_permissions,
                                        )
                                    }
                                    className={cn(
                                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                        form.data.inherit_permissions
                                            ? 'bg-primary'
                                            : 'bg-[#D6DDD9] dark:bg-muted',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'pointer-events-none inline-block size-4.5 rounded-full bg-white shadow-xs transition-transform',
                                            form.data.inherit_permissions
                                                ? 'translate-x-[22px]'
                                                : 'translate-x-[3px]',
                                        )}
                                    />
                                </button>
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
                                onApplyToDescription={
                                    handleApplyOcrToDescription
                                }
                            />
                        )}
                    </div>

                    {/* Right Info & Actions Column matching design */}
                    <div className="w-full shrink-0 space-y-4 lg:h-full lg:w-[300px] lg:overflow-y-auto lg:pr-1">
                        {/* Informasi Card (design parity) */}
                        <div className="rounded-[14px] border border-border bg-card p-5">
                            <h2 className="text-[15px] font-bold text-foreground">
                                Informasi
                            </h2>

                            <dl className="mt-4 grid grid-cols-[88px_1fr] gap-x-3 gap-y-3 text-[13px]">
                                <dt className="text-muted-foreground">Nomor</dt>
                                <dd className="font-semibold text-foreground">
                                    {previewMeta.documentNumber}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Folder
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {folder.path}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Pemilik
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {previewMeta.ownerName}
                                </dd>

                                <dt className="text-muted-foreground">
                                    Hak akses
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {form.data.inherit_permissions
                                        ? 'Diwarisi dari folder'
                                        : 'Khusus dokumen'}
                                </dd>

                                <dt className="text-muted-foreground">Tag</dt>
                                <dd className="font-semibold text-foreground">
                                    {selectedTags.length > 0 ? (
                                        <span className="flex flex-wrap gap-1.5">
                                            {selectedTags.map((tag) => (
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
                                        Dokumen tersimpan sebagai versi v1.0
                                        beserta hasil ekstraksi teks OCR.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E4F3EC] text-[11px] font-bold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                        2
                                    </span>
                                    <span>
                                        Nomor dokumen dibuat otomatis oleh
                                        sistem.
                                    </span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E4F3EC] text-[11px] font-bold text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                        3
                                    </span>
                                    <span>
                                        Pratinjau PDF dan hasil OCR dapat
                                        dilihat langsung di halaman detail.
                                    </span>
                                </li>
                            </ol>
                        </div>

                        <div className="space-y-2.5">
                            <button
                                type="button"
                                disabled={
                                    form.processing || !form.data.title.trim()
                                }
                                onClick={() => handleSubmit('submit_review')}
                                data-test="submit-review-button"
                                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {form.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan & Ajukan Review'}
                            </button>

                            <button
                                type="button"
                                disabled={
                                    form.processing || !form.data.title.trim()
                                }
                                onClick={() => handleSubmit('draft')}
                                data-test="save-draft-button"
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
