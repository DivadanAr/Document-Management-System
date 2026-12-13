import { Head, Link } from '@inertiajs/react';
import { ShieldAlert } from 'lucide-react';
import { dashboard } from '@/routes';

export default function Forbidden() {
    return (
        <>
            <Head title="403 - Akses Ditolak" />
            <div className="flex min-h-dvh w-full items-center justify-center bg-background p-4 text-foreground">
                <div className="w-full max-w-md rounded-[10px] border border-border bg-card p-8 text-center">
                    <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-[10px] bg-sidebar text-status-rejected">
                        <ShieldAlert className="size-6" />
                    </div>
                    <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                        Error 403
                    </p>
                    <h1 className="mt-1 text-xl font-bold text-foreground">
                        Akses Ditolak
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Anda tidak memiliki izin untuk membuka halaman ini.
                    </p>
                    <Link
                        href={dashboard()}
                        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-[7px] bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Kembali ke Dashboard
                    </Link>
                </div>
            </div>
        </>
    );
}
