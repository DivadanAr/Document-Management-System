import {
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Download,
    Eye,
    FileText,
    Loader2,
    ScanText,
    Sparkles,
    Square,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';
import type {
    PDFDocumentLoadingTask,
    PDFDocumentProxy,
    RenderTask,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    createPdfLoadingTask,
    extractDocumentTextWithOcr,
    formatFileSizeId,
    isImageFile,
    isPdfFile,
    OCR_LANGUAGE_OPTIONS,
    type OcrLanguageOption,
    type OcrProgressState,
} from '@/lib/document-ocr';
import { cn } from '@/lib/utils';

type DocumentPreviewCardProps = {
    source: File | string | null;
    fileName: string;
    fileSize: number;
    mimeType?: string | null;
    initialPageCount?: number | null;
    downloadUrl?: string | null;
    ocrText: string;
    ocrLanguage: OcrLanguageOption;
    editableOcr?: boolean;
    savingOcr?: boolean;
    onOcrLanguageChange?: (lang: OcrLanguageOption) => void;
    onOcrTextChange?: (text: string) => void;
    onOcrComplete?: (result: {
        text: string;
        pageCount: number;
        language: OcrLanguageOption;
    }) => void;
    onPageCountDetected?: (pageCount: number) => void;
    onApplyToDescription?: (text: string) => void;
    onSaveOcr?: () => void;
    hasUnsavedOcr?: boolean;
    compact?: boolean;
};

export function DocumentPreviewCard({
    source,
    fileName,
    fileSize,
    mimeType,
    initialPageCount = null,
    downloadUrl = null,
    ocrText,
    ocrLanguage,
    editableOcr = false,
    savingOcr = false,
    onOcrLanguageChange,
    onOcrTextChange,
    onOcrComplete,
    onPageCountDetected,
    onApplyToDescription,
    onSaveOcr,
    hasUnsavedOcr = false,
    compact = false,
}: DocumentPreviewCardProps) {
    const isPdf = isPdfFile(fileName, mimeType);
    const isImage = isImageFile(fileName, mimeType);
    const supportsOcr = (isPdf || isImage) && source !== null;

    const [activeTab, setActiveTab] = useState<'preview' | 'ocr'>('preview');
    const [pageCount, setPageCount] = useState<number | null>(
        initialPageCount ?? (isImage ? 1 : null),
    );
    const [currentPage, setCurrentPage] = useState(1);
    const [zoom, setZoom] = useState(1);
    const [pdfLoading, setPdfLoading] = useState(false);
    const [pdfError, setPdfError] = useState<string | null>(null);
    const [pdfVersion, setPdfVersion] = useState(0);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

    const [ocrRunning, setOcrRunning] = useState(false);
    const [ocrProgress, setOcrProgress] = useState<OcrProgressState | null>(
        null,
    );
    const [ocrError, setOcrError] = useState<string | null>(null);
    const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
    const [copied, setCopied] = useState(false);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
    const renderTaskRef = useRef<RenderTask | null>(null);
    const ocrAbortRef = useRef<AbortController | null>(null);
    const onPageCountDetectedRef = useRef(onPageCountDetected);
    const lastReportedPageCountRef = useRef<number | null>(initialPageCount);

    useEffect(() => {
        onPageCountDetectedRef.current = onPageCountDetected;
    }, [onPageCountDetected]);

    const reportPageCount = (count: number) => {
        if (lastReportedPageCountRef.current !== count) {
            lastReportedPageCountRef.current = count;
            onPageCountDetectedRef.current?.(count);
        }
    };

    // Manage image object URL lifecycle for File sources
    useEffect(() => {
        if (!isImage || source === null) {
            setImagePreviewUrl(null);
            return;
        }

        if (typeof source === 'string') {
            setImagePreviewUrl(source);
            setPageCount(1);
            reportPageCount(1);
            return;
        }

        const objectUrl = URL.createObjectURL(source);
        setImagePreviewUrl(objectUrl);
        setPageCount(1);
        reportPageCount(1);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [isImage, source]);

    // Load PDF document via pdfjs-dist
    useEffect(() => {
        if (!isPdf || source === null) {
            if (pdfDocRef.current) {
                void pdfDocRef.current.loadingTask.destroy().catch(() => {});
                pdfDocRef.current = null;
            }
            return;
        }

        let cancelled = false;
        let activeLoadingTask: PDFDocumentLoadingTask | null = null;
        setPdfLoading(true);
        setPdfError(null);
        setCurrentPage(1);

        void (async () => {
            try {
                const loadingTask = await createPdfLoadingTask(source);
                if (cancelled) {
                    await loadingTask.destroy().catch(() => {});
                    return;
                }

                activeLoadingTask = loadingTask;
                const loadedPdf = await loadingTask.promise;

                if (cancelled) {
                    await loadedPdf.loadingTask.destroy().catch(() => {});
                    return;
                }

                if (pdfDocRef.current) {
                    await pdfDocRef.current.loadingTask
                        .destroy()
                        .catch(() => {});
                }

                pdfDocRef.current = loadedPdf;
                setPageCount(loadedPdf.numPages);
                reportPageCount(loadedPdf.numPages);
                setPdfVersion((v) => v + 1);
            } catch (err) {
                if (!cancelled) {
                    console.error('PDF preview load error:', err);
                    const detail =
                        err instanceof Error && err.message
                            ? ` (${err.message})`
                            : '';
                    setPdfError(
                        `Gagal memuat pratinjau PDF. Pastikan file PDF tidak rusak atau terproteksi.${detail}`,
                    );
                }
            } finally {
                if (!cancelled) {
                    setPdfLoading(false);
                }
            }
        })();

        return () => {
            cancelled = true;
            if (renderTaskRef.current) {
                renderTaskRef.current.cancel();
                renderTaskRef.current = null;
            }
            if (activeLoadingTask) {
                void activeLoadingTask.destroy().catch(() => {});
            }
            if (pdfDocRef.current) {
                void pdfDocRef.current.loadingTask.destroy().catch(() => {});
                pdfDocRef.current = null;
            }
        };
    }, [isPdf, source]);

    // Render active PDF page onto canvas
    useEffect(() => {
        if (activeTab !== 'preview' || !isPdf) {
            return;
        }

        const pdfDoc = pdfDocRef.current;
        const canvas = canvasRef.current;
        if (!pdfDoc || !canvas) {
            return;
        }

        let cancelled = false;

        void (async () => {
            try {
                if (renderTaskRef.current) {
                    renderTaskRef.current.cancel();
                    renderTaskRef.current = null;
                }

                const page = await pdfDoc.getPage(currentPage);
                if (cancelled) {
                    return;
                }

                const baseScale = compact ? 1.15 : 1.35;
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const cssViewport = page.getViewport({
                    scale: baseScale * zoom,
                });
                const renderViewport = page.getViewport({
                    scale: baseScale * zoom * dpr,
                });

                canvas.width = Math.ceil(renderViewport.width);
                canvas.height = Math.ceil(renderViewport.height);
                canvas.style.width = `${Math.ceil(cssViewport.width)}px`;
                canvas.style.height = `${Math.ceil(cssViewport.height)}px`;

                const task = page.render({
                    canvas,
                    viewport: renderViewport,
                });
                renderTaskRef.current = task;

                await task.promise;
                if (!cancelled) {
                    renderTaskRef.current = null;
                }
            } catch (err: unknown) {
                const isCancel =
                    err instanceof Error &&
                    err.name === 'RenderingCancelledException';
                if (!cancelled && !isCancel) {
                    console.error('PDF page render error:', err);
                    setPdfError('Gagal merender halaman PDF.');
                }
            }
        })();

        return () => {
            cancelled = true;
            if (renderTaskRef.current) {
                renderTaskRef.current.cancel();
                renderTaskRef.current = null;
            }
        };
    }, [activeTab, currentPage, isPdf, zoom, pdfVersion, compact]);

    // Cancel running OCR on unmount or source change
    useEffect(() => {
        return () => {
            ocrAbortRef.current?.abort();
        };
    }, [source]);

    const handleRunOcr = async () => {
        if (!supportsOcr || source === null || ocrRunning) {
            return;
        }

        ocrAbortRef.current?.abort();
        const controller = new AbortController();
        ocrAbortRef.current = controller;

        setOcrRunning(true);
        setOcrError(null);
        setOcrProgress({
            progress: 5,
            statusText: 'Memulai Tesseract OCR...',
        });

        try {
            const result = await extractDocumentTextWithOcr({
                source,
                fileName,
                mimeType,
                language: ocrLanguage,
                maxPages: 10,
                signal: controller.signal,
                onProgress: (state) => setOcrProgress(state),
            });

            setOcrConfidence(result.confidence);
            onOcrTextChange?.(result.text);
            onOcrComplete?.({
                text: result.text,
                pageCount: result.pageCount,
                language: ocrLanguage,
            });
            setActiveTab('ocr');

            if (result.text) {
                const pageNote =
                    result.pageCount > result.scannedPages
                        ? ` (${result.scannedPages} dari ${result.pageCount} halaman pertama)`
                        : '';
                toast.success(
                    `OCR selesai${pageNote}. Akurasi estimasi ${result.confidence}%.`,
                );
            } else {
                toast.info(
                    'OCR selesai, tetapi tidak ditemukan teks yang terbaca pada dokumen ini.',
                );
            }
        } catch (err: unknown) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                toast.info('Proses OCR dibatalkan.');
            } else {
                console.error('OCR failed:', err);
                const message =
                    err instanceof Error
                        ? err.message
                        : 'Gagal menjalankan OCR Tesseract.';
                setOcrError(message);
                toast.error(message);
            }
        } finally {
            setOcrRunning(false);
            ocrAbortRef.current = null;
        }
    };

    const handleCancelOcr = () => {
        ocrAbortRef.current?.abort();
    };

    const handleCopyOcr = async () => {
        if (!ocrText.trim()) {
            return;
        }

        try {
            await navigator.clipboard.writeText(ocrText);
            setCopied(true);
            toast.success('Hasil teks OCR disalin ke clipboard.');
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Gagal menyalin teks ke clipboard.');
        }
    };

    const metaParts: string[] = [fileName, formatFileSizeId(fileSize)];
    if (pageCount !== null && pageCount > 0) {
        metaParts.push(`${pageCount} halaman`);
    }

    const wordCount = ocrText.trim()
        ? ocrText.trim().split(/\s+/).filter(Boolean).length
        : 0;

    return (
        <div className="rounded-[14px] border border-border bg-card p-4 sm:p-5">
            {/* Header Bar matching design: filename · size · pages + clean controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5">
                <p className="min-w-0 truncate text-[12.5px] font-medium text-muted-foreground">
                    {metaParts.join(' · ')}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                    {/* PDF Pagination & Zoom */}
                    {activeTab === 'preview' && isPdf && pageCount && (
                        <div className="inline-flex items-center gap-1 rounded-[8px] border border-border bg-background px-1.5 py-1 text-[12px] text-muted-foreground">
                            {pageCount > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCurrentPage((p) =>
                                                Math.max(1, p - 1),
                                            )
                                        }
                                        disabled={currentPage <= 1}
                                        aria-label="Halaman sebelumnya"
                                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[5px] transition-colors hover:bg-sidebar hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft className="size-3.5" />
                                    </button>
                                    <span className="px-1 font-medium text-foreground tabular-nums">
                                        {currentPage} / {pageCount}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCurrentPage((p) =>
                                                Math.min(pageCount, p + 1),
                                            )
                                        }
                                        disabled={currentPage >= pageCount}
                                        aria-label="Halaman berikutnya"
                                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[5px] transition-colors hover:bg-sidebar hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronRight className="size-3.5" />
                                    </button>
                                    <span className="mx-0.5 h-3.5 w-px bg-border" />
                                </>
                            )}
                            <button
                                type="button"
                                onClick={() =>
                                    setZoom((z) =>
                                        Math.max(
                                            0.6,
                                            Number((z - 0.15).toFixed(2)),
                                        ),
                                    )
                                }
                                disabled={zoom <= 0.6}
                                aria-label="Perkecil"
                                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[5px] transition-colors hover:bg-sidebar hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ZoomOut className="size-3.5" />
                            </button>
                            <span className="min-w-[38px] text-center font-medium text-foreground tabular-nums">
                                {Math.round(zoom * 100)}%
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setZoom((z) =>
                                        Math.min(
                                            2,
                                            Number((z + 0.15).toFixed(2)),
                                        ),
                                    )
                                }
                                disabled={zoom >= 2}
                                aria-label="Perbesar"
                                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[5px] transition-colors hover:bg-sidebar hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ZoomIn className="size-3.5" />
                            </button>
                        </div>
                    )}

                    {/* Mode Switch: Pratinjau / Hasil OCR */}
                    {(supportsOcr || ocrText.trim().length > 0) && (
                        <div className="inline-flex items-center rounded-[8px] border border-border bg-muted/40 p-0.5 text-[12px] font-semibold">
                            <button
                                type="button"
                                onClick={() => setActiveTab('preview')}
                                className={cn(
                                    'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 transition-colors',
                                    activeTab === 'preview'
                                        ? 'bg-card text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <Eye className="size-3.5" />
                                <span>Pratinjau</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('ocr')}
                                className={cn(
                                    'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 transition-colors',
                                    activeTab === 'ocr'
                                        ? 'bg-card text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <ScanText className="size-3.5" />
                                <span>Hasil OCR</span>
                                {ocrText.trim().length > 0 && (
                                    <span className="size-1.5 rounded-full bg-primary" />
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Active OCR Progress Banner (visible on either tab) */}
            {ocrRunning && ocrProgress && (
                <div className="mb-3.5 rounded-[10px] border border-primary/20 bg-[#F2F7F4] px-3.5 py-2.5 dark:bg-primary/10">
                    <div className="flex items-center justify-between gap-3 text-[12px]">
                        <span className="flex items-center gap-2 font-medium text-foreground">
                            <Loader2 className="size-3.5 animate-spin text-primary" />
                            <span>{ocrProgress.statusText}</span>
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-primary tabular-nums">
                                {ocrProgress.progress}%
                            </span>
                            <button
                                type="button"
                                onClick={handleCancelOcr}
                                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[6px] border border-border bg-card px-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-destructive"
                            >
                                <Square className="size-2.5 fill-current" />
                                Batal
                            </button>
                        </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                        <div
                            className="h-full rounded-full bg-primary transition-all duration-200"
                            style={{ width: `${ocrProgress.progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Main Preview Surface matching design screenshot */}
            {activeTab === 'preview' ? (
                <div
                    className={cn(
                        'relative flex flex-col items-center justify-center overflow-auto rounded-[12px] bg-[#EEF5F1] p-5 sm:p-8 dark:bg-primary/10',
                        compact ? 'min-h-[340px]' : 'min-h-[520px]',
                    )}
                >
                    {isPdf && source !== null ? (
                        <>
                            {pdfLoading && (
                                <div className="flex flex-col items-center gap-2.5 py-16 text-[13px] text-muted-foreground">
                                    <Loader2 className="size-6 animate-spin text-primary" />
                                    <span>Memuat pratinjau PDF...</span>
                                </div>
                            )}

                            {pdfError && !pdfLoading && (
                                <div className="max-w-sm rounded-[10px] bg-white p-6 text-center shadow-sm dark:bg-card">
                                    <FileText className="mx-auto size-8 text-muted-foreground" />
                                    <p className="mt-2.5 text-[13px] font-semibold text-foreground">
                                        Pratinjau tidak tersedia
                                    </p>
                                    <p className="mt-1 text-[12px] text-muted-foreground">
                                        {pdfError}
                                    </p>
                                </div>
                            )}

                            <div
                                className={cn(
                                    'mx-auto max-w-full overflow-hidden rounded-[8px] bg-white shadow-[0_10px_30px_rgba(16,42,30,0.08)] ring-1 ring-black/[0.04]',
                                    (pdfLoading || pdfError) && 'hidden',
                                )}
                            >
                                <canvas
                                    ref={canvasRef}
                                    className="block max-w-full"
                                />
                            </div>
                        </>
                    ) : isImage && imagePreviewUrl ? (
                        <div className="mx-auto max-w-full overflow-hidden rounded-[8px] bg-white p-2 shadow-[0_10px_30px_rgba(16,42,30,0.08)] ring-1 ring-black/[0.04]">
                            <img
                                src={imagePreviewUrl}
                                alt={fileName}
                                className={cn(
                                    'block max-w-full rounded-[4px] object-contain',
                                    compact ? 'max-h-[420px]' : 'max-h-[640px]',
                                )}
                            />
                        </div>
                    ) : (
                        <div className="mx-auto w-full max-w-md rounded-[10px] bg-white p-8 text-center shadow-[0_10px_30px_rgba(16,42,30,0.08)] dark:bg-card">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-[12px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300">
                                <FileText className="size-6" />
                            </span>
                            <p className="mt-4 truncate text-[14px] font-semibold text-foreground">
                                {fileName}
                            </p>
                            <p className="mt-1 text-[12.5px] text-muted-foreground">
                                Pratinjau PDF.js dan ekstraksi OCR Tesseract
                                tersedia untuk file PDF dan gambar (PNG, JPG,
                                WEBP).
                            </p>
                            {downloadUrl && (
                                <a
                                    href={downloadUrl}
                                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                >
                                    <Download className="size-3.5" />
                                    Unduh File
                                </a>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                /* OCR Result Panel */
                <div className="space-y-3.5 rounded-[12px] bg-[#EEF5F1] p-4 sm:p-5 dark:bg-primary/10">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                            {supportsOcr && onOcrLanguageChange && (
                                <select
                                    value={ocrLanguage}
                                    onChange={(e) =>
                                        onOcrLanguageChange(
                                            e.target.value as OcrLanguageOption,
                                        )
                                    }
                                    disabled={ocrRunning}
                                    aria-label="Bahasa OCR"
                                    className="h-8.5 rounded-[8px] border border-border bg-white px-2.5 text-[12px] font-medium text-foreground focus:border-primary focus:outline-none dark:bg-card"
                                >
                                    {OCR_LANGUAGE_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            )}

                            {supportsOcr && (
                                <button
                                    type="button"
                                    onClick={() => void handleRunOcr()}
                                    disabled={ocrRunning}
                                    className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[8px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {ocrRunning ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                        <ScanText className="size-3.5" />
                                    )}
                                    <span>
                                        {ocrText.trim()
                                            ? 'Ekstrak Ulang OCR'
                                            : 'Jalankan OCR Tesseract'}
                                    </span>
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {ocrText.trim().length > 0 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => void handleCopyOcr()}
                                        className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[8px] border border-border bg-white px-3 text-[12px] font-semibold text-foreground transition-colors hover:bg-sidebar dark:bg-card"
                                    >
                                        {copied ? (
                                            <Check className="size-3.5 text-primary" />
                                        ) : (
                                            <Copy className="size-3.5" />
                                        )}
                                        <span>
                                            {copied ? 'Tersalin' : 'Salin'}
                                        </span>
                                    </button>

                                    {onApplyToDescription && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onApplyToDescription(ocrText)
                                            }
                                            className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[8px] border border-primary/30 bg-[#E4F3EC] px-3 text-[12px] font-semibold text-[#1A7A58] transition-colors hover:bg-[#d5ece0] dark:bg-primary/20 dark:text-emerald-300"
                                        >
                                            <Sparkles className="size-3.5" />
                                            <span>Isi ke Deskripsi</span>
                                        </button>
                                    )}
                                </>
                            )}

                            {onSaveOcr && hasUnsavedOcr && (
                                <button
                                    type="button"
                                    onClick={onSaveOcr}
                                    disabled={savingOcr}
                                    className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[8px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                                >
                                    {savingOcr && (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    )}
                                    <span>Simpan Hasil OCR</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {ocrError && (
                        <p className="rounded-[8px] bg-[#FDE8E8] px-3 py-2 text-[12px] text-[#C83232]">
                            {ocrError}
                        </p>
                    )}

                    <div className="rounded-[10px] bg-white p-4 shadow-[0_6px_20px_rgba(16,42,30,0.06)] ring-1 ring-black/[0.04] dark:bg-card">
                        {editableOcr ? (
                            <textarea
                                rows={compact ? 10 : 14}
                                value={ocrText}
                                onChange={(e) =>
                                    onOcrTextChange?.(e.target.value)
                                }
                                placeholder="Belum ada teks hasil OCR. Klik 'Jalankan OCR Tesseract' untuk mengekstrak teks dari dokumen ini."
                                className="w-full resize-y border-0 bg-transparent text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
                            />
                        ) : ocrText.trim().length > 0 ? (
                            <pre className="max-h-[460px] overflow-y-auto font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-foreground">
                                {ocrText}
                            </pre>
                        ) : (
                            <div className="py-12 text-center">
                                <ScanText className="mx-auto size-8 text-muted-foreground/70" />
                                <p className="mt-2.5 text-[13.5px] font-semibold text-foreground">
                                    Belum ada teks OCR tersimpan
                                </p>
                                <p className="mt-1 text-[12px] text-muted-foreground">
                                    Klik tombol &ldquo;Jalankan OCR
                                    Tesseract&rdquo; di atas untuk mengekstrak
                                    teks dari dokumen ini.
                                </p>
                            </div>
                        )}

                        {ocrText.trim().length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11.5px] text-muted-foreground">
                                <span>
                                    {wordCount.toLocaleString('id-ID')} kata ·{' '}
                                    {ocrText
                                        .trim()
                                        .length.toLocaleString('id-ID')}{' '}
                                    karakter
                                </span>
                                {ocrConfidence !== null && (
                                    <span>
                                        Estimasi akurasi OCR: {ocrConfidence}%
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Quick OCR Footer Strip when viewing Preview tab and OCR hasn't been run yet */}
            {activeTab === 'preview' && supportsOcr && !ocrRunning && (
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-primary/15 bg-[#F2F7F4] px-3.5 py-2.5 dark:bg-primary/10">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-white text-primary shadow-xs dark:bg-card dark:text-emerald-300">
                            <ScanText className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-foreground">
                                {ocrText.trim().length > 0
                                    ? `Teks OCR siap (${wordCount.toLocaleString('id-ID')} kata diekstrak)`
                                    : 'Ekstrak teks dokumen dengan OCR Tesseract'}
                            </p>
                            <p className="text-[11.5px] text-muted-foreground">
                                {ocrText.trim().length > 0
                                    ? 'Buka tab Hasil OCR untuk melihat, menyalin, atau mengedit teks.'
                                    : isPdf
                                      ? 'Membaca teks hingga 10 halaman pertama langsung di browser.'
                                      : 'Membaca teks dari gambar dokumen langsung di browser.'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {onOcrLanguageChange && (
                            <select
                                value={ocrLanguage}
                                onChange={(e) =>
                                    onOcrLanguageChange(
                                        e.target.value as OcrLanguageOption,
                                    )
                                }
                                aria-label="Pilih bahasa OCR"
                                className="h-8.5 rounded-[8px] border border-border bg-white px-2.5 text-[12px] font-medium text-foreground focus:border-primary focus:outline-none dark:bg-card"
                            >
                                {OCR_LANGUAGE_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={() => void handleRunOcr()}
                            data-test="run-ocr-button"
                            className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[8px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            <ScanText className="size-3.5" />
                            <span>
                                {ocrText.trim().length > 0
                                    ? 'Scan Ulang'
                                    : 'Jalankan OCR'}
                            </span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
