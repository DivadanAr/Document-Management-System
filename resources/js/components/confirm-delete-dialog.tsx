import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

type ConfirmDeleteDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title?: string;
    description: string;
    confirmLabel?: string;
    isProcessing?: boolean;
    onConfirm: () => void;
};

export function ConfirmDeleteDialog({
    open,
    onOpenChange,
    title = 'Apakah Anda yakin ingin menghapus?',
    description,
    confirmLabel = 'Ya, Hapus',
    isProcessing = false,
    onConfirm,
}: ConfirmDeleteDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-0 overflow-hidden rounded-[16px] p-6 sm:max-w-[420px]">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-[18px] font-bold tracking-[-0.01em] text-foreground">
                        {title}
                    </DialogTitle>
                    <DialogDescription className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                        {description}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => onOpenChange(false)}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-background px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-sidebar disabled:opacity-60"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={onConfirm}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] bg-[#C83232] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B02828] disabled:opacity-60"
                    >
                        {isProcessing ? 'Menghapus...' : confirmLabel}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
