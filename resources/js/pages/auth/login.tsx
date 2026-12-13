import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="Masuk" />

            {status && (
                <div className="mb-5 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-[#247158] dark:bg-emerald-950/50 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-5">
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300"
                                >
                                    Email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="name@perusahaan.co.id"
                                    className="h-11 rounded-lg border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 shadow-none placeholder:text-zinc-400 focus-visible:border-[#247158] focus-visible:ring-[#247158]/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label
                                    htmlFor="password"
                                    className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300"
                                >
                                    Password
                                </Label>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="••••••••••"
                                    className="h-11 rounded-lg border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 shadow-none placeholder:text-zinc-400 focus-visible:border-[#247158] focus-visible:ring-[#247158]/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center justify-between pt-0.5">
                                <div className="flex items-center space-x-2.5">
                                    <Checkbox
                                        id="remember"
                                        name="remember"
                                        tabIndex={3}
                                        className="size-4 rounded-[4px] border-zinc-300 shadow-none focus-visible:border-[#247158] focus-visible:ring-[#247158]/20 data-[state=checked]:border-[#247158] data-[state=checked]:bg-[#247158] dark:border-zinc-700"
                                    />
                                    <Label
                                        htmlFor="remember"
                                        className="cursor-pointer text-[13px] font-normal text-zinc-500 dark:text-zinc-400"
                                    >
                                        Ingat saya
                                    </Label>
                                </div>

                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="text-[13px] font-semibold text-[#247158] no-underline hover:text-[#1A5642] hover:underline dark:text-emerald-400"
                                        tabIndex={5}
                                    >
                                        Lupa password?
                                    </TextLink>
                                )}
                            </div>

                            <Button
                                type="submit"
                                className="mt-1 h-11 w-full cursor-pointer rounded-lg bg-[#247158] text-sm font-medium text-white shadow-none hover:bg-[#1D5C47] focus-visible:border-[#247158] focus-visible:ring-[#247158]/30 dark:bg-[#247158] dark:hover:bg-[#1D5C47]"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                Masuk
                            </Button>
                        </div>

                        <p className="mt-5 text-[12px] leading-relaxed text-zinc-400 dark:text-zinc-500">
                            Akun yang dinonaktifkan tidak bisa masuk. Hubungi
                            Admin untuk mengaktifkannya kembali.
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Selamat datang kembali',
    description: 'Masuk untuk membuka dokumen dan antrean review Anda.',
};
