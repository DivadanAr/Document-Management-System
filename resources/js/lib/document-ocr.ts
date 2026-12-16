import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type {
    PDFDocumentLoadingTask,
    PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker, OEM } from 'tesseract.js';

let workerConfigured = false;
const PDF_WORKER_VERSION = '6.5.438-legacy';

export function ensurePdfWorkerConfigured(): void {
    if (!workerConfigured) {
        const origin =
            typeof window !== 'undefined' ? window.location.origin : '';
        pdfjsLib.GlobalWorkerOptions.workerSrc = `${origin}/pdfjs/pdf.worker.min.js?v=${PDF_WORKER_VERSION}`;
        workerConfigured = true;
    }
}

export function isPdfFile(fileName: string, mimeType?: string | null): boolean {
    if (mimeType && mimeType.toLowerCase().includes('pdf')) {
        return true;
    }

    return /\.pdf$/i.test(fileName);
}

export function isImageFile(
    fileName: string,
    mimeType?: string | null,
): boolean {
    if (mimeType && mimeType.toLowerCase().startsWith('image/')) {
        return true;
    }

    return /\.(png|jpe?g|webp|bmp|gif)$/i.test(fileName);
}

export function formatFileSizeId(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export async function createPdfLoadingTask(
    source: File | string,
): Promise<PDFDocumentLoadingTask> {
    ensurePdfWorkerConfigured();

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const commonParams = {
        cMapUrl: `${origin}/pdfjs/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${origin}/pdfjs/standard_fonts/`,
    };

    if (typeof source === 'string') {
        return pdfjsLib.getDocument({
            ...commonParams,
            url: source,
            withCredentials: true,
        });
    }

    const buffer = await source.arrayBuffer();

    return pdfjsLib.getDocument({
        ...commonParams,
        data: new Uint8Array(buffer),
    });
}

export async function loadPdfDocument(
    source: File | string,
): Promise<PDFDocumentProxy> {
    const loadingTask = await createPdfLoadingTask(source);

    return loadingTask.promise;
}

export type OcrLanguageOption = 'ind+eng' | 'ind' | 'eng';

export const OCR_LANGUAGE_OPTIONS: Array<{
    value: OcrLanguageOption;
    label: string;
}> = [
    { value: 'ind+eng', label: 'Indonesia & Inggris' },
    { value: 'ind', label: 'Indonesia' },
    { value: 'eng', label: 'Inggris' },
];

export type OcrProgressState = {
    progress: number;
    statusText: string;
};

export type OcrExtractionResult = {
    text: string;
    pageCount: number;
    scannedPages: number;
    confidence: number;
};

function translateTesseractStatus(status: string): string {
    switch (status) {
        case 'loading tesseract core':
            return 'Memuat mesin Tesseract...';
        case 'initializing tesseract':
            return 'Menginisialisasi OCR...';
        case 'loading language traineddata':
            return 'Memuat data bahasa OCR...';
        case 'initializing api':
            return 'Menyiapkan pengenalan teks...';
        case 'recognizing text':
            return 'Membaca teks dokumen...';
        default:
            return 'Memproses OCR...';
    }
}

async function resolveImageForOcr(source: File | string): Promise<File | Blob> {
    if (typeof source !== 'string') {
        return source;
    }

    const response = await fetch(source, { credentials: 'same-origin' });
    if (!response.ok) {
        throw new Error(
            `Gagal memuat gambar dokumen untuk OCR (HTTP ${response.status}).`,
        );
    }

    return response.blob();
}

export async function extractDocumentTextWithOcr(params: {
    source: File | string;
    fileName: string;
    mimeType?: string | null;
    language: OcrLanguageOption;
    maxPages?: number;
    signal?: AbortSignal;
    onProgress?: (state: OcrProgressState) => void;
}): Promise<OcrExtractionResult> {
    const {
        source,
        fileName,
        mimeType,
        language,
        maxPages = 10,
        signal,
        onProgress,
    } = params;

    const isPdf = isPdfFile(fileName, mimeType);
    const isImage = isImageFile(fileName, mimeType);

    if (!isPdf && !isImage) {
        throw new Error(
            'OCR hanya mendukung file PDF atau gambar (PNG, JPG, WEBP).',
        );
    }

    const throwIfAborted = () => {
        if (signal?.aborted) {
            throw new DOMException('Proses OCR dibatalkan.', 'AbortError');
        }
    };

    onProgress?.({
        progress: 5,
        statusText: 'Menyiapkan mesin Tesseract OCR...',
    });

    let currentStepIndex = 0;
    let totalSteps = 1;

    const origin = window.location.origin;
    let workerErrorReject: ((err: Error) => void) | null = null;
    const workerErrorPromise = new Promise<never>((_, reject) => {
        workerErrorReject = reject;
    });

    const workerPromise = createWorker(language, OEM.LSTM_ONLY, {
        workerPath: `${origin}/tesseract/worker.min.js`,
        corePath: `${origin}/tesseract`,
        langPath: `${origin}/tesseract/lang`,
        workerBlobURL: false,
        logger: (message) => {
            if (signal?.aborted) {
                return;
            }
            const stepFraction =
                typeof message.progress === 'number' ? message.progress : 0;
            const overall = Math.min(
                98,
                Math.max(
                    5,
                    Math.round(
                        ((currentStepIndex + stepFraction) / totalSteps) * 100,
                    ),
                ),
            );
            const baseLabel = translateTesseractStatus(message.status);
            const pageLabel =
                totalSteps > 1
                    ? ` (halaman ${currentStepIndex + 1}/${totalSteps})`
                    : '';

            onProgress?.({
                progress: overall,
                statusText: `${baseLabel}${pageLabel}`,
            });
        },
        errorHandler: (err: unknown) => {
            const message =
                err instanceof Error
                    ? err.message
                    : typeof err === 'string'
                      ? err
                      : 'Terjadi kesalahan pada worker Tesseract OCR.';
            workerErrorReject?.(new Error(message));
        },
    });

    const worker = await Promise.race([workerPromise, workerErrorPromise]);

    let pdfDoc: PDFDocumentProxy | null = null;

    try {
        throwIfAborted();

        if (isImage) {
            totalSteps = 1;
            currentStepIndex = 0;

            const imageInput = await resolveImageForOcr(source);
            throwIfAborted();

            const result = await worker.recognize(imageInput);
            throwIfAborted();

            onProgress?.({
                progress: 100,
                statusText: 'Ekstraksi teks selesai.',
            });

            return {
                text: result.data.text.trim(),
                pageCount: 1,
                scannedPages: 1,
                confidence: Math.round(result.data.confidence),
            };
        }

        pdfDoc = await loadPdfDocument(source);
        throwIfAborted();

        const pageCount = pdfDoc.numPages;
        const pagesToScan = Math.min(pageCount, maxPages);
        totalSteps = pagesToScan;

        const pageTexts: string[] = [];
        let confidenceSum = 0;

        for (let pageNumber = 1; pageNumber <= pagesToScan; pageNumber += 1) {
            throwIfAborted();
            currentStepIndex = pageNumber - 1;

            onProgress?.({
                progress: Math.round(((pageNumber - 1) / pagesToScan) * 100),
                statusText: `Merender halaman ${pageNumber} dari ${pagesToScan}...`,
            });

            const page = await pdfDoc.getPage(pageNumber);
            const viewport = page.getViewport({ scale: 2.0 });

            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);

            const renderTask = page.render({
                canvas,
                viewport,
            });
            await renderTask.promise;

            throwIfAborted();

            const recognized = await worker.recognize(canvas);
            const cleanedText = recognized.data.text.trim();
            confidenceSum += recognized.data.confidence;

            if (cleanedText) {
                pageTexts.push(
                    pagesToScan > 1
                        ? `--- Halaman ${pageNumber} ---\n${cleanedText}`
                        : cleanedText,
                );
            }

            canvas.width = 0;
            canvas.height = 0;
        }

        onProgress?.({
            progress: 100,
            statusText: 'Ekstraksi teks selesai.',
        });

        return {
            text: pageTexts.join('\n\n').trim(),
            pageCount,
            scannedPages: pagesToScan,
            confidence:
                pagesToScan > 0 ? Math.round(confidenceSum / pagesToScan) : 0,
        };
    } finally {
        await worker.terminate().catch(() => {});
        if (pdfDoc) {
            await pdfDoc.loadingTask.destroy().catch(() => {});
        }
    }
}
