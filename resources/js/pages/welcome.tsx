import { Head, Link, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    FileText,
    GitBranch,
    Moon,
    MousePointerClick,
    ScanText,
    ShieldCheck,
    Sun,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useAppearance } from '@/hooks/use-appearance';
import { dashboard, login } from '@/routes';
/* @chisel-registration */
import { register } from '@/routes';
/* @end-chisel-registration */

export default function Welcome() {
    const { auth, name } = usePage().props;
    const appName =
        typeof name === 'string' && name.length > 0 ? name : 'Docsly';
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';

    const toggleAppearance = () => {
        updateAppearance(isDark ? 'light' : 'dark');
    };

    const primaryHref = auth.user ? dashboard() : login();

    return (
        <>
            <Head title="Selamat Datang" />
            <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
                {/* Ambient harmonious background gradients */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10"
                >
                    <div className="absolute -top-24 -left-24 h-[480px] w-[480px] rounded-full bg-[#edf4f1] opacity-90 blur-3xl dark:bg-[#162922]/60" />
                    <div className="absolute top-16 -right-24 h-[520px] w-[520px] rounded-full bg-[#247158]/10 opacity-80 blur-3xl dark:bg-[#247158]/20" />
                    <div className="absolute bottom-0 left-1/2 h-[360px] w-[680px] -translate-x-1/2 rounded-full bg-[#edf4f1]/70 blur-3xl dark:bg-[#13221c]/40" />
                </div>

                {/* Top Header */}
                <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 font-bold tracking-tight"
                    >
                        <span className="flex size-9 items-center justify-center rounded-full bg-[#247158] text-white shadow-xs">
                            <AppLogoIcon className="size-4.5 fill-current" />
                        </span>
                        <span className="text-lg font-extrabold text-foreground">
                            {appName}
                        </span>
                    </Link>

                    {/* Center floating pill navigation */}
                    

                    {/* Right actions */}
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={toggleAppearance}
                            aria-label={
                                isDark
                                    ? 'Ganti ke mode terang'
                                    : 'Ganti ke mode gelap'
                            }
                            title={isDark ? 'Mode terang' : 'Mode gelap'}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card/85 text-foreground shadow-xs backdrop-blur-md transition-colors hover:bg-accent"
                        >
                            {isDark ? (
                                <Sun className="size-4" />
                            ) : (
                                <Moon className="size-4" />
                            )}
                        </button>

                        {auth.user ? (
                            <Link
                                href={dashboard()}
                                className="inline-flex h-9 items-center rounded-full bg-[#247158] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1d5c47]"
                            >
                                Dashboard
                            </Link>
                        ) : (
                            <>
                                {/* <div className="hidden items-center rounded-full border border-border/80 bg-card/85 p-1 shadow-xs backdrop-blur-md sm:flex">
                                    <Link
                                        href={login()}
                                        className="rounded-full bg-secondary px-3.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/80"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href={register()}
                                        className="rounded-full px-3.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                                    >
                                        Daftar
                                    </Link>
                                </div> */}

                                <Link
                                    href={login()}
                                    className="inline-flex h-9 items-center rounded-full bg-[#247158] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1d5c47]"
                                >
                                    Masuk Akun
                                </Link>
                            </>
                        )}
                    </div>
                </header>

                <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
                    {/* Eyebrow */}
                    <div className="flex justify-center">
                        <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-[#247158]" />
                            <span>
                                Sistem Manajemen Dokumen &amp; Kontrol Akses
                            </span>
                            <span className="size-1.5 rounded-full bg-[#247158]" />
                        </p>
                    </div>

                    {/* Hero Headline Box with Floating Side Cards */}
                    <section className="relative mt-5 flex flex-col items-center">
                        {/* Left floating mini card */}
                        <div className="pointer-events-none absolute top-4 left-0 hidden w-44 rounded-xl border border-border/80 bg-card/90 p-3 shadow-sm backdrop-blur-md lg:block">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-foreground">
                                    Kontrol Akses
                                </span>
                                <span className="size-2 rounded-full bg-[#0c8861]" />
                            </div>
                            <div className="mt-2.5 space-y-1.5">
                                <div className="h-2 w-4/5 rounded-full bg-secondary" />
                                <div className="h-2 w-3/5 rounded-full bg-secondary/70" />
                            </div>
                        </div>

                        {/* Right floating mini card */}
                        <div className="pointer-events-none absolute top-4 right-0 hidden w-44 flex-col items-center rounded-xl border border-border/80 bg-card/90 p-3 text-center shadow-sm backdrop-blur-md lg:flex">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-[#247158] text-white">
                                <ShieldCheck className="size-4" />
                            </span>
                            <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
                                • Pantau aktivitas &amp; revisi tim
                            </p>
                        </div>

                        {/* Dashed-border framed headline */}
                        <div className="relative w-full max-w-3xl rounded-2xl border border-dashed border-[#247158]/30 bg-card/45 px-6 py-7 text-center shadow-xs backdrop-blur-xs sm:px-12 sm:py-9">
                            <h1 className="text-3xl leading-[1.15] font-extrabold tracking-tight text-foreground sm:text-5xl">
                                Berhenti Mengelola Berkas.
                                <br />
                                Mulai Kendalikan Semua!
                            </h1>

                            <span
                                aria-hidden="true"
                                className="absolute right-6 bottom-4 hidden text-[#247158] sm:inline-flex"
                            >
                                <MousePointerClick className="size-7" />
                            </span>
                        </div>

                        <p className="mt-5 max-w-xl text-center text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Dokumen perusahaan tidak seharusnya tersebar tanpa
                            kendali. Atur izin folder, alur review, dan audit
                            dalam satu tempat.
                        </p>

                        {/* Single centered Get Started button */}
                        <div className="mt-6 flex justify-center">
                            <Link
                                href={primaryHref}
                                className="inline-flex h-11 items-center justify-center rounded-full bg-[#247158] px-8 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#1d5c47] hover:shadow-md"
                            >
                                Get Started
                            </Link>
                        </div>
                    </section>

                    {/* 3-Card Connected Showcase */}
                    <section
                        id="fitur"
                        className="mt-12 grid items-stretch gap-5 lg:grid-cols-12"
                    >
                        {/* Left Card */}
                        <div
                            id="alur"
                            className="flex flex-col justify-between rounded-2xl border border-dashed border-[#247158]/25 bg-card/65 p-5 text-center backdrop-blur-xs lg:col-span-3"
                        >
                            <div>
                                <div className="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-[#247158]/10 text-[#247158] dark:text-emerald-400">
                                    <GitBranch className="size-5" />
                                </div>
                                <h2 className="text-base font-bold text-foreground">
                                    Kelola Versi &amp; Revisi Dokumen
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Riwayat perubahan tercatat rapi
                                </p>
                            </div>

                            <div className="mt-5 rounded-xl border border-dashed border-border bg-background/75 p-4">
                                <div className="mb-2.5 flex items-center justify-center gap-1.5">
                                    <span className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                                        v1.0
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        →
                                    </span>
                                    <span className="rounded-md border border-[#247158]/30 bg-[#247158]/10 px-2 py-0.5 text-[11px] font-semibold text-[#247158] dark:text-emerald-400">
                                        v2.1
                                    </span>
                                </div>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Unggah revisi baru, bandingkan status
                                    review, dan pratinjau berkas langsung di
                                    browser.
                                </p>
                            </div>
                        </div>

                        {/* Center Visual Card (without Send Message button) */}
                        <div
                            id="keamanan"
                            className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#247158]/30 bg-card/70 p-6 backdrop-blur-xs lg:col-span-6"
                            style={{
                                backgroundImage:
                                    'radial-gradient(circle at 1px 1px, rgba(36, 113, 88, 0.12) 1px, transparent 0)',
                                backgroundSize: '18px 18px',
                            }}
                        >
                            <div className="grid w-full items-center gap-5 sm:grid-cols-12">
                                {/* Friendly Document Assistant Illustration */}
                                <div className="flex flex-col items-center justify-center sm:col-span-5">
                                    <div className="relative flex size-32 items-center justify-center rounded-full bg-[#edf4f1] shadow-inner dark:bg-[#1b2722]">
                                        <div className="flex flex-col items-center">
                                            <div className="flex size-16 items-center justify-center rounded-2xl border-2 border-[#247158]/30 bg-card shadow-sm">
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <div className="flex gap-2.5">
                                                        <span className="size-2 rounded-full bg-[#247158]" />
                                                        <span className="size-2 rounded-full bg-[#247158]" />
                                                    </div>
                                                    <span className="h-1 w-5 rounded-full bg-[#247158]/60" />
                                                </div>
                                            </div>
                                            <div className="mt-2 flex items-center gap-1 rounded-full bg-[#247158] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                                <ShieldCheck className="size-3" />
                                                <span>Terproteksi</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Workflow / Review Conversation Bubbles */}
                                <div className="space-y-3 sm:col-span-7">
                                    <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3 shadow-xs">
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#edf4f1] text-[#247158] dark:bg-[#1b2722] dark:text-emerald-400">
                                            <FileText className="size-3.5" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-foreground">
                                                Staff • Pengajuan Review
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                Dokumen Kebijakan Keamanan v2.1
                                                siap ditinjau.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="ml-4 flex items-start gap-2.5 rounded-xl border border-[#247158]/25 bg-[#edf4f1]/80 p-3 shadow-xs dark:bg-[#1b2722]/90">
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#247158] text-white">
                                            <CheckCircle2 className="size-3.5" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-foreground">
                                                Manajer • Disetujui
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                Versi disetujui dan tercatat di
                                                audit log sistem.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Card */}
                        <div className="flex flex-col justify-between rounded-2xl border border-dashed border-[#247158]/25 bg-card/65 p-5 text-center backdrop-blur-xs lg:col-span-3">
                            <div>
                                <div className="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-[#247158]/10 text-[#247158] dark:text-emerald-400">
                                    <ScanText className="size-5" />
                                </div>
                                <h2 className="text-base font-bold text-foreground">
                                    Pencarian OCR Dokumen
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Temukan isi dokumen secara instan
                                </p>
                            </div>

                            <div className="mt-5 rounded-xl border border-dashed border-border bg-background/75 p-4">
                                <div className="mx-auto mb-2 flex size-8 items-center justify-center rounded-lg bg-secondary text-[#247158] dark:text-emerald-400">
                                    <ScanText className="size-4" />
                                </div>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Ekstrak teks dari berkas PDF maupun gambar
                                    agar pencarian konten lebih cepat dan
                                    akurat.
                                </p>
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-border/60 bg-background/60 backdrop-blur-xs">
                    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
                        <p>
                            &copy; {new Date().getFullYear()} {appName}. Sistem
                            Manajemen Dokumen.
                        </p>
                        <Link
                            href={primaryHref}
                            className="font-semibold text-[#247158] hover:underline dark:text-emerald-400"
                        >
                            {auth.user ? 'Buka Dashboard' : 'Masuk ke Aplikasi'}
                        </Link>
                    </div>
                </footer>
            </div>
        </>
    );
}
