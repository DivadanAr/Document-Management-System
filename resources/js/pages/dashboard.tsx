import { Head } from '@inertiajs/react';

export default function Dashboard() {
    return (
        <>
            <Head title="Dashboard" />
            <div className="rounded-[10px] border border-border bg-card p-6 sm:p-8">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Dashboard
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Halaman ini segera dibuat
                </p>
            </div>
        </>
    );
}
