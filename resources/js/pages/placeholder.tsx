import { Head } from '@inertiajs/react';

type Props = {
    title: string;
};

export default function Placeholder({ title }: Props) {
    return (
        <>
            <Head title={title} />
            <div className="rounded-[10px] border border-border bg-card p-6 sm:p-8">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {title}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Halaman ini segera dibuat
                </p>
            </div>
        </>
    );
}
