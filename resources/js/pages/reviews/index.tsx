import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    FileText,
    LayoutGrid,
    LayoutList,
} from 'lucide-react';
import { useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { DocumentOption } from '@/types';

type ReviewItem = {
    id: number;
    documentNumber: string;
    title: string;
    version: string;
    submitterName: string;
    folderId: number;
    folderPath: string;
    submittedAtLabel: string;
    isOverdue: boolean;
    hasFile: boolean;
};

type ReviewFilters = {
    sort: 'oldest' | 'newest';
    folder: string;
    submitter: string;
};

type ReviewsPageProps = {
    reviews: ReviewItem[];
    totalPendingCount: number;
    filters: ReviewFilters;
    folderOptions: DocumentOption[];
    submitterOptions: DocumentOption[];
};

const SORT_OPTIONS: DocumentOption[] = [
    { value: 'oldest', label: 'Terlama' },
    { value: 'newest', label: 'Terbaru' },
];

function FilterPillDropdown({
    label,
    allLabel,
    value,
    options,
    onChange,
    prefixLabel,
}: {
    label: string;
    allLabel?: string;
    value: string;
    options: DocumentOption[];
    onChange: (nextValue: string) => void;
    prefixLabel?: string;
}) {
    const selectedOption = options.find((opt) => opt.value === value);
    const displayText = prefixLabel
        ? `${prefixLabel}: ${selectedOption?.label ?? label}`
        : value === 'all'
          ? label
          : (selectedOption?.label ?? label);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-sidebar',
                        !prefixLabel && value !== 'all' && 'border-primary/40',
                    )}
                >
                    <span>{displayText}</span>
                    <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="start"
                className="max-h-64 min-w-44 overflow-y-auto rounded-[10px]"
            >
                {allLabel && (
                    <DropdownMenuItem
                        onClick={() => onChange('all')}
                        className="cursor-pointer justify-between text-[12.5px]"
                    >
                        <span>{allLabel}</span>
                        {value === 'all' && (
                            <Check className="size-3.5 text-primary" />
                        )}
                    </DropdownMenuItem>
                )}
                {options.map((option) => (
                    <DropdownMenuItem
                        key={option.value}
                        onClick={() => onChange(option.value)}
                        className="cursor-pointer justify-between text-[12.5px]"
                    >
                        <span className="truncate">{option.label}</span>
                        {value === option.value && (
                            <Check className="size-3.5 text-primary" />
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function ReviewsIndex({
    reviews,
    totalPendingCount,
    filters,
    folderOptions,
    submitterOptions,
}: ReviewsPageProps) {
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

    const updateFilter = (key: keyof ReviewFilters, value: string) => {
        const nextFilters = {
            ...filters,
            [key]: value,
        };

        const query: Record<string, string> = {};
        if (nextFilters.sort !== 'oldest') {
            query.sort = nextFilters.sort;
        }
        if (nextFilters.folder !== 'all') {
            query.folder = nextFilters.folder;
        }
        if (nextFilters.submitter !== 'all') {
            query.submitter = nextFilters.submitter;
        }

        router.get('/antrian-review', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title="Antrian Review" />

            <div className="space-y-5">
                {/* Header */}
                <div>
                    <p className="text-[12.5px] font-medium text-muted-foreground">
                        {totalPendingCount} dokumen menunggu keputusan Anda
                    </p>
                    <h1 className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                        Antrian Review
                    </h1>
                </div>

                {/* Filter Pills & List/Grid Toggle */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                        <FilterPillDropdown
                            label="Terlama"
                            prefixLabel="Urutkan"
                            value={filters.sort}
                            options={SORT_OPTIONS}
                            onChange={(val) => updateFilter('sort', val)}
                        />
                        <FilterPillDropdown
                            label="Folder"
                            allLabel="Semua folder"
                            value={filters.folder}
                            options={folderOptions}
                            onChange={(val) => updateFilter('folder', val)}
                        />
                        <FilterPillDropdown
                            label="Pengaju"
                            allLabel="Semua pengaju"
                            value={filters.submitter}
                            options={submitterOptions}
                            onChange={(val) => updateFilter('submitter', val)}
                        />
                    </div>

                    <div
                        role="group"
                        aria-label="Mode tampilan antrian review"
                        className="inline-flex self-start rounded-[9px] border border-border bg-card p-1 sm:self-auto"
                    >
                        <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            aria-pressed={viewMode === 'list'}
                            className={cn(
                                'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-semibold transition-colors',
                                viewMode === 'list'
                                    ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <LayoutList className="size-3.5" />
                            List
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            aria-pressed={viewMode === 'grid'}
                            className={cn(
                                'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-semibold transition-colors',
                                viewMode === 'grid'
                                    ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-primary/20 dark:text-emerald-300'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <LayoutGrid className="size-3.5" />
                            Grid
                        </button>
                    </div>
                </div>

                {/* Review Queue Content: List or Grid */}
                {reviews.length > 0 ? (
                    viewMode === 'list' ? (
                        <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                            {reviews.map((item) => (
                                <div
                                    key={item.id}
                                    data-test={`review-row-${item.id}`}
                                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-sidebar/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                                >
                                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300">
                                            <FileText className="size-4.5" />
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/antrian-review/${item.id}`}
                                                    className="truncate text-[14px] font-semibold text-foreground hover:text-primary hover:underline"
                                                >
                                                    {item.title}
                                                </Link>
                                                <span className="text-[12.5px] text-muted-foreground">
                                                    {item.version}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                                {item.submitterName} ·{' '}
                                                {item.folderPath}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end sm:gap-4">
                                        <div className="flex flex-col items-start sm:items-end">
                                            <span className="text-[12px] text-muted-foreground">
                                                Diajukan {item.submittedAtLabel}
                                            </span>
                                            {item.isOverdue && (
                                                <span className="mt-1 inline-flex items-center rounded-[6px] bg-[#FDE8E8] px-2 py-0.5 text-[11px] font-semibold text-[#C83232] dark:bg-red-950/50 dark:text-red-300">
                                                    Lebih dari 3 hari
                                                </span>
                                            )}
                                        </div>

                                        <Link
                                            href={`/antrian-review/${item.id}`}
                                            data-test={`review-button-${item.id}`}
                                            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                        >
                                            Review
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {reviews.map((item) => (
                                <div
                                    key={item.id}
                                    data-test={`review-card-${item.id}`}
                                    className="flex flex-col justify-between rounded-[14px] border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-sidebar/30"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300">
                                            <FileText className="size-3.5" />
                                        </span>
                                        <Link
                                            href={`/antrian-review/${item.id}`}
                                            className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
                                        >
                                            {item.title}
                                        </Link>
                                        <span className="shrink-0 text-[11.5px] text-muted-foreground">
                                            {item.version}
                                        </span>
                                    </div>

                                    <div className="relative mt-3 flex h-28 flex-col items-center justify-center rounded-[10px] border border-border/70 bg-sidebar/50 px-3 text-center">
                                        <span className="flex size-11 items-center justify-center rounded-[12px] bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300">
                                            <FileText className="size-5.5" />
                                        </span>
                                        <span className="mt-2 line-clamp-1 text-[11.5px] font-medium text-muted-foreground">
                                            {item.folderPath}
                                        </span>

                                        {item.isOverdue && (
                                            <span className="absolute top-2 right-2 inline-flex items-center rounded-[5px] bg-[#FDE8E8] px-1.5 py-0.5 text-[10px] font-semibold text-[#C83232] dark:bg-red-950/50 dark:text-red-300">
                                                Lebih dari 3 hari
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                                        <span className="truncate">
                                            {item.submitterName}
                                        </span>
                                        <span className="shrink-0">
                                            {item.submittedAtLabel}
                                        </span>
                                    </div>

                                    <Link
                                        href={`/antrian-review/${item.id}`}
                                        data-test={`review-button-${item.id}`}
                                        className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                                    >
                                        Review
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    <div className="rounded-[14px] border border-border bg-card px-5 py-12 text-center">
                        <p className="text-sm text-muted-foreground">
                            Tidak ada dokumen yang menunggu review saat ini.
                        </p>
                    </div>
                )}
            </div>
        </>
    );
}
