import { Link } from '@inertiajs/react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="min-h-dvh w-full bg-white p-4 sm:p-6 dark:bg-zinc-950">
            <div className="mx-auto grid min-h-[calc(100dvh-2rem)] w-full grid-cols-1 gap-6 sm:min-h-[calc(100dvh-3rem)] lg:grid-cols-[minmax(0,47.5%)_1fr]">
                <div className="relative hidden flex-col justify-between overflow-hidden rounded-[20px] bg-[#247158] text-white lg:flex">
                    <div className="relative z-10 px-10 pt-11 xl:px-12 xl:pt-14">
                        <Link
                            href={home()}
                            className="inline-block text-[40px] leading-none font-semibold tracking-[-0.02em] text-white xl:text-[44px]"
                        >
                            Docsly
                        </Link>
                        <p className="mt-4 max-w-[295px] text-[15px] leading-relaxed text-white/85">
                            Semua dokumen perusahaan, dalam satu alur yang rapi.
                        </p>
                    </div>

                    <div className="relative mt-6 flex w-full items-end justify-center px-4 pb-5 xl:px-6 xl:pb-7">
                        <img
                            src="/images/docs-login.svg"
                            alt="Ilustrasi dokumen Docsly"
                            className="pointer-events-none h-auto w-full max-w-[540px] translate-x-[3.5%] select-none"
                        />
                    </div>
                </div>

                <div className="flex flex-col items-center justify-center px-4 py-8 sm:px-8">
                    <div className="w-full max-w-[380px]">
                        <Link
                            href={home()}
                            className="mb-8 inline-block text-2xl font-semibold tracking-tight text-[#247158] lg:hidden dark:text-emerald-400"
                        >
                            Docsly
                        </Link>

                        <div className="mb-7 space-y-1.5">
                            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-zinc-900 dark:text-zinc-100">
                                {title}
                            </h1>
                            {description && (
                                <p className="text-[14px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                                    {description}
                                </p>
                            )}
                        </div>

                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
