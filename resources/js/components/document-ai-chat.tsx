import { Bot, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { cn } from '@/lib/utils';

type ChatMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
};

type DocumentAiChatProps = {
    documentId: number;
    versionId: number | null;
    versionLabel: string;
    hasSavedOcr: boolean;
};

function getCsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));

    return match ? decodeURIComponent(match.split('=')[1] ?? '') : '';
}

export function DocumentAiChat({
    documentId,
    versionId,
    versionLabel,
    hasSavedOcr,
}: DocumentAiChatProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isClearing, setIsClearing] = useState(false);
    const [clearDialogOpen, setClearDialogOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        setErrorMessage(null);
        setIsLoadingHistory(true);

        const query = versionId !== null ? `?version_id=${versionId}` : '';

        fetch(`/dokumen/${documentId}/tanya-ai${query}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Gagal memuat riwayat percakapan.');
                }
                const data = (await response.json()) as {
                    messages?: ChatMessage[];
                };
                setMessages(data.messages ?? []);
            })
            .catch((error: unknown) => {
                if ((error as Error).name !== 'AbortError') {
                    setMessages([]);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoadingHistory(false);
                }
            });

        return () => controller.abort();
    }, [documentId, versionId]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const trimmed = input.trim();

        if (!trimmed || isLoading || !hasSavedOcr) {
            return;
        }

        const optimisticId = `temp-user-${Date.now()}`;
        const optimisticMessage: ChatMessage = {
            id: optimisticId,
            role: 'user',
            content: trimmed,
        };

        setMessages((prev) => [...prev, optimisticMessage]);
        setInput('');
        setErrorMessage(null);
        setIsLoading(true);

        try {
            const response = await fetch(`/dokumen/${documentId}/tanya-ai`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    question: trimmed,
                    version_id: versionId,
                }),
            });

            const data = (await response.json().catch(() => ({}))) as {
                answer?: string;
                message?: string;
                userMessage?: ChatMessage;
                assistantMessage?: ChatMessage;
            };

            if (!response.ok || !data.answer) {
                throw new Error(
                    data.message ??
                        'Gagal mendapatkan jawaban AI untuk dokumen ini.',
                );
            }

            setMessages((prev) => {
                const withoutOptimistic = prev.filter(
                    (msg) => msg.id !== optimisticId,
                );
                const nextUser = data.userMessage ?? optimisticMessage;
                const nextAssistant = data.assistantMessage ?? {
                    id: `assistant-${Date.now()}`,
                    role: 'assistant' as const,
                    content: data.answer as string,
                };
                return [...withoutOptimistic, nextUser, nextAssistant];
            });
        } catch (error) {
            setMessages((prev) =>
                prev.filter((msg) => msg.id !== optimisticId),
            );
            setInput(trimmed);
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : 'Terjadi kesalahan saat menghubungi AI.',
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleConfirmClear = async () => {
        setIsClearing(true);
        const query = versionId !== null ? `?version_id=${versionId}` : '';

        try {
            const response = await fetch(
                `/dokumen/${documentId}/tanya-ai${query}`,
                {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-XSRF-TOKEN': getCsrfToken(),
                    },
                },
            );

            if (!response.ok) {
                throw new Error('Gagal menghapus riwayat percakapan.');
            }

            setMessages([]);
            setErrorMessage(null);
            setClearDialogOpen(false);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : 'Gagal menghapus riwayat percakapan.',
            );
        } finally {
            setIsClearing(false);
        }
    };

    return (
        <>
            <div className="rounded-[14px] border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-[#E4F3EC] text-primary dark:bg-primary/20 dark:text-emerald-300">
                            <Sparkles className="size-4" />
                        </span>
                        <div>
                            <h2 className="text-[14px] font-bold text-foreground">
                                Tanya AI Dokumen
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Khusus konteks versi {versionLabel}
                            </p>
                        </div>
                    </div>

                    {messages.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setClearDialogOpen(true)}
                            aria-label="Bersihkan percakapan AI"
                            title="Bersihkan percakapan"
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-sidebar hover:text-destructive"
                        >
                            <Trash2 className="size-3.5" />
                        </button>
                    )}
                </div>

                {!hasSavedOcr && messages.length === 0 && !isLoadingHistory ? (
                    <div className="mt-3 rounded-[10px] border border-dashed border-border bg-sidebar/40 p-3.5 text-[12px] leading-relaxed text-muted-foreground">
                        Teks OCR untuk versi{' '}
                        <span className="font-semibold text-foreground">
                            {versionLabel}
                        </span>{' '}
                        belum tersimpan. Jalankan dan simpan OCR pada panel
                        pratinjau terlebih dahulu agar AI dapat membaca isi
                        dokumen.
                    </div>
                ) : (
                    <>
                        <div
                            ref={scrollRef}
                            className="mt-3 max-h-[280px] min-h-[120px] space-y-2.5 overflow-y-auto rounded-[10px] border border-border bg-sidebar/30 p-3"
                        >
                            {isLoadingHistory ? (
                                <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-muted-foreground">
                                    <Loader2 className="size-3.5 animate-spin text-primary" />
                                    <span>Memuat riwayat percakapan...</span>
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-5 text-center">
                                    <Bot className="size-6 text-primary/70" />
                                    <p className="mt-2 text-[12px] font-medium text-foreground">
                                        Tanyakan apa saja tentang isi dokumen
                                        ini
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                        AI hanya menjawab berdasarkan teks OCR
                                        versi {versionLabel} dan menolak
                                        pertanyaan di luar konteks.
                                    </p>
                                </div>
                            ) : (
                                messages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className={cn(
                                            'flex',
                                            msg.role === 'user'
                                                ? 'justify-end'
                                                : 'justify-start',
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'max-w-[88%] rounded-[10px] px-3 py-2 text-[12.5px] leading-relaxed whitespace-pre-line',
                                                msg.role === 'user'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'border border-border bg-card text-foreground',
                                            )}
                                        >
                                            {msg.content}
                                        </div>
                                    </div>
                                ))
                            )}

                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="inline-flex items-center gap-2 rounded-[10px] border border-border bg-card px-3 py-2 text-[12px] text-muted-foreground">
                                        <Loader2 className="size-3.5 animate-spin text-primary" />
                                        <span>
                                            Menganalisis isi dokumen...
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {errorMessage && (
                            <p className="mt-2 rounded-[8px] border border-destructive/30 bg-destructive/10 px-3 py-2 text-[11.5px] text-destructive">
                                {errorMessage}
                            </p>
                        )}

                        {hasSavedOcr && (
                            <form
                                onSubmit={handleSubmit}
                                className="mt-3 flex items-center gap-2"
                            >
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    disabled={isLoading}
                                    placeholder="Tanya isi dokumen ini..."
                                    className="h-9 min-w-0 flex-1 rounded-[8px] border border-border bg-background px-3 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none disabled:opacity-60"
                                />
                                <button
                                    type="submit"
                                    disabled={
                                        isLoading || input.trim().length < 2
                                    }
                                    aria-label="Kirim pertanyaan ke AI"
                                    className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[8px] bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isLoading ? (
                                        <Loader2 className="size-4 animate-spin" />
                                    ) : (
                                        <Send className="size-4" />
                                    )}
                                </button>
                            </form>
                        )}
                    </>
                )}
            </div>

            <ConfirmDeleteDialog
                open={clearDialogOpen}
                onOpenChange={(open) => {
                    if (!open && !isClearing) {
                        setClearDialogOpen(false);
                    }
                }}
                description={`Apakah Anda yakin ingin menghapus riwayat percakapan AI untuk versi ${versionLabel}? Tindakan ini tidak dapat dikembalikan.`}
                confirmLabel="Ya, Hapus"
                isProcessing={isClearing}
                onConfirm={handleConfirmClear}
            />
        </>
    );
}
