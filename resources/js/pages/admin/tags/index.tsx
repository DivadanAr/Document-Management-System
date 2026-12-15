import { Head, router, useForm } from '@inertiajs/react';
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Tag as TagIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { MasterTagItem } from '@/types';

type TagsPageProps = {
    tags: MasterTagItem[];
};

const TAG_COLOR_SWATCHES = [
    { hex: '#EF6461', label: 'Merah' },
    { hex: '#E8A33D', label: 'Kuning' },
    { hex: '#247158', label: 'Hijau Tua' },
    { hex: '#0C8861', label: 'Hijau' },
    { hex: '#00A6FB', label: 'Biru' },
    { hex: '#7C5CD6', label: 'Ungu' },
    { hex: '#D15B97', label: 'Merah Muda' },
    { hex: '#6E7772', label: 'Abu-abu' },
] as const;

const DEFAULT_TAG_COLOR = '#247158';

function TagFormModal({
    tag,
    open,
    onOpenChange,
}: {
    tag: MasterTagItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const isEditing = tag !== null;

    const form = useForm({
        name: tag?.name ?? '',
        color_hex: tag?.colorHex ?? DEFAULT_TAG_COLOR,
    });

    useEffect(() => {
        if (open) {
            form.setData({
                name: tag?.name ?? '',
                color_hex: tag?.colorHex ?? DEFAULT_TAG_COLOR,
            });
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, tag]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (isEditing && tag) {
            form.patch(`/admin/master-tag/${tag.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Tag "${form.data.name}" berhasil diperbarui.`);
                    onOpenChange(false);
                },
            });

            return;
        }

        form.post('/admin/master-tag', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Tag "${form.data.name}" berhasil ditambahkan.`);
                onOpenChange(false);
            },
        });
    };

    const previewName = form.data.name.trim() || 'Kontrak';
    const selectedColor = form.data.color_hex || DEFAULT_TAG_COLOR;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-0 overflow-hidden rounded-[16px] p-6 sm:max-w-[420px]">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-[18px] font-bold tracking-[-0.01em] text-foreground">
                        {isEditing ? 'Edit tag' : 'Tag baru'}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {isEditing
                            ? 'Perbarui nama dan warna tag terkontrol.'
                            : 'Tambahkan tag terkontrol baru untuk dokumen.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                    <div>
                        <Label
                            htmlFor="tag-name"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Nama tag
                        </Label>
                        <Input
                            id="tag-name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder="Mis. Kontrak"
                            autoFocus
                            className="mt-2 h-11 rounded-[10px] text-[13.5px]"
                        />
                        {form.errors.name && (
                            <p className="mt-1.5 text-xs text-destructive">
                                {form.errors.name}
                            </p>
                        )}
                    </div>

                    <div>
                        <p className="text-[12.5px] font-medium text-muted-foreground">
                            Warna
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                            {TAG_COLOR_SWATCHES.map((swatch) => {
                                const isSelected =
                                    selectedColor.toUpperCase() === swatch.hex;

                                return (
                                    <button
                                        key={swatch.hex}
                                        type="button"
                                        aria-label={`Pilih warna ${swatch.label}`}
                                        aria-pressed={isSelected}
                                        onClick={() =>
                                            form.setData('color_hex', swatch.hex)
                                        }
                                        style={{ backgroundColor: swatch.hex }}
                                        className={cn(
                                            'size-7 cursor-pointer rounded-full transition-transform hover:scale-105 focus-visible:outline-none',
                                            isSelected
                                                ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                                                : 'ring-1 ring-black/5',
                                        )}
                                    />
                                );
                            })}
                        </div>
                        {form.errors.color_hex && (
                            <p className="mt-1.5 text-xs text-destructive">
                                {form.errors.color_hex}
                            </p>
                        )}
                    </div>

                    <div>
                        <p className="text-[12.5px] font-medium text-muted-foreground">
                            Pratinjau
                        </p>
                        <div className="mt-2">
                            <span
                                style={{
                                    backgroundColor: `${selectedColor}24`,
                                    color: selectedColor,
                                }}
                                className="inline-flex items-center rounded-[7px] px-2.5 py-1 text-[12.5px] font-semibold"
                            >
                                #{previewName}
                            </span>
                        </div>
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                        >
                            {form.processing
                                ? 'Menyimpan...'
                                : isEditing
                                  ? 'Simpan perubahan'
                                  : 'Simpan tag'}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function MasterTagsIndex({ tags }: TagsPageProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTag, setEditingTag] = useState<MasterTagItem | null>(null);

    const openCreateModal = () => {
        setEditingTag(null);
        setModalOpen(true);
    };

    const openEditModal = (tag: MasterTagItem) => {
        setEditingTag(tag);
        setModalOpen(true);
    };

    const handleToggleActive = (tag: MasterTagItem) => {
        const nextActive = !tag.isActive;

        router.patch(
            `/admin/master-tag/${tag.id}`,
            { is_active: nextActive },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        nextActive
                            ? `Tag "${tag.name}" diaktifkan kembali.`
                            : `Tag "${tag.name}" diarsipkan.`,
                    );
                },
            },
        );
    };

    return (
        <>
            <Head title="Master Tag" />

            <div className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-[12.5px] font-medium text-muted-foreground">
                            Daftar tag terkontrol untuk seluruh dokumen
                        </p>
                        <h1 className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                            Master Tag
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        data-test="create-tag-button"
                        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Tag Baru
                    </button>
                </div>

                <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                    {tags.length > 0 ? (
                        tags.map((tag) => (
                            <div
                                key={tag.id}
                                onClick={() => openEditModal(tag)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        openEditModal(tag);
                                    }
                                }}
                                data-test={`tag-row-${tag.id}`}
                                className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-sidebar/50 focus-visible:bg-sidebar/50 focus-visible:outline-none sm:px-5"
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                    <span
                                        style={{
                                            backgroundColor: `${tag.colorHex}1F`,
                                            color: tag.colorHex,
                                        }}
                                        className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
                                    >
                                        <TagIcon className="size-4.5" />
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <p
                                            className={cn(
                                                'truncate text-[14px] font-semibold',
                                                tag.isActive
                                                    ? 'text-foreground'
                                                    : 'text-muted-foreground',
                                            )}
                                        >
                                            {tag.name}
                                        </p>

                                        <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                            {tag.colorHex} · {tag.documentCount}{' '}
                                            dokumen
                                        </p>
                                    </div>
                                </div>

                                <div
                                    className="flex shrink-0 items-center gap-3 sm:gap-4"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <span
                                        className={cn(
                                            'inline-flex min-w-[64px] items-center justify-center rounded-[7px] px-2.5 py-1 text-[12px] font-semibold',
                                            tag.isActive
                                                ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300'
                                                : 'bg-[#EEF2F0] text-[#6E7772] dark:bg-muted dark:text-muted-foreground',
                                        )}
                                    >
                                        {tag.isActive ? 'Aktif' : 'Diarsipkan'}
                                    </span>

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                aria-label={`Aksi untuk ${tag.name}`}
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
                                                onClick={() => openEditModal(tag)}
                                                className="cursor-pointer gap-2 text-[13px]"
                                            >
                                                <Pencil className="size-3.5" />
                                                Edit tag
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleToggleActive(tag)
                                                }
                                                className="cursor-pointer gap-2 text-[13px]"
                                            >
                                                {tag.isActive ? (
                                                    <>
                                                        <Archive className="size-3.5" />
                                                        Arsipkan
                                                    </>
                                                ) : (
                                                    <>
                                                        <ArchiveRestore className="size-3.5" />
                                                        Aktifkan kembali
                                                    </>
                                                )}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                            Belum ada tag yang terdaftar. Klik &ldquo;Tag Baru&rdquo; untuk menambahkan tag pertama.
                        </div>
                    )}
                </div>
            </div>

            <TagFormModal
                tag={editingTag}
                open={modalOpen}
                onOpenChange={setModalOpen}
            />
        </>
    );
}
