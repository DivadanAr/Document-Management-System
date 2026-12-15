import { Head, router, useForm } from '@inertiajs/react';
import { ChevronDown, MoreHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import type { AdminUserItem } from '@/types';

type UsersPageProps = {
    users: AdminUserItem[];
    totalUsersCount: number;
    filters: {
        status: 'all' | 'active' | 'inactive';
        admin: 'all' | 'admin' | 'non_admin';
    };
};

function SwitchToggle({
    id,
    checked,
    onChange,
    label,
    description,
}: {
    id: string;
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    description: string;
}) {
    return (
        <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
                <Label
                    htmlFor={id}
                    className="cursor-pointer text-[13.5px] font-semibold text-foreground"
                >
                    {label}
                </Label>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {description}
                </p>
            </div>

            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    checked ? 'bg-primary' : 'bg-[#D6DDD9] dark:bg-muted',
                )}
            >
                <span
                    className={cn(
                        'pointer-events-none inline-block size-4.5 rounded-full bg-white shadow-xs transition-transform',
                        checked ? 'translate-x-[22px]' : 'translate-x-[3px]',
                    )}
                />
            </button>
        </div>
    );
}

function UserDetailModal({
    user,
    open,
    onOpenChange,
}: {
    user: AdminUserItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const getInitials = useInitials();
    const [sendingReset, setSendingReset] = useState(false);

    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? ('staff' as 'staff' | 'manajer'),
        is_active: user?.isActive ?? true,
        is_system_admin: user?.isSystemAdmin ?? false,
    });

    useEffect(() => {
        if (user) {
            form.setData({
                name: user.name,
                email: user.email,
                role: user.role,
                is_active: user.isActive,
                is_system_admin: user.isSystemAdmin,
            });
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    if (!user) {
        return null;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.patch(`/admin/pengguna/${user.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Perubahan untuk ${form.data.name} berhasil disimpan.`);
                onOpenChange(false);
            },
        });
    };

    const handleSendResetPassword = () => {
        setSendingReset(true);

        router.post(
            `/admin/pengguna/${user.id}/reset-password`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Tautan reset password dikirim ke ${user.email}.`);
                },
                onError: () => {
                    toast.error('Gagal mengirim tautan reset password.');
                },
                onFinish: () => setSendingReset(false),
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[14px] border border-border bg-card p-5 sm:max-w-sm">
                <DialogHeader className="text-left">
                    <div className="flex items-center gap-3 pr-6">
                        <span
                            className={cn(
                                'flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold',
                                user.isActive
                                    ? 'bg-[#DCEAE3] text-primary dark:bg-primary/20 dark:text-emerald-300'
                                    : 'bg-[#EEF2F0] text-muted-foreground dark:bg-muted',
                            )}
                        >
                            {getInitials(user.name)}
                        </span>
                        <div className="min-w-0">
                            <DialogTitle className="truncate text-[15px] font-bold text-foreground">
                                {user.name}
                            </DialogTitle>
                            <DialogDescription className="mt-0.5 text-[11.5px] text-muted-foreground">
                                {user.lastLoginAt
                                    ? `Terakhir masuk ${user.lastLoginAt}`
                                    : 'Belum pernah masuk'}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-1 space-y-3">
                    <div className="space-y-1">
                        <Label htmlFor="edit-user-name" className="text-[12.5px] font-semibold">
                            Nama
                        </Label>
                        <Input
                            id="edit-user-name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            required
                            className="h-9 rounded-[8px] text-[13px]"
                        />
                        {form.errors.name && (
                            <p className="text-xs text-destructive">{form.errors.name}</p>
                        )}
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="edit-user-email" className="text-[12.5px] font-semibold">
                            Email
                        </Label>
                        <Input
                            id="edit-user-email"
                            type="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            required
                            className="h-9 rounded-[8px] text-[13px]"
                        />
                        {form.errors.email && (
                            <p className="text-xs text-destructive">{form.errors.email}</p>
                        )}
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="edit-user-role" className="text-[12.5px] font-semibold">
                            Peran Dasar
                        </Label>
                        <select
                            id="edit-user-role"
                            value={form.data.role}
                            onChange={(e) =>
                                form.setData('role', e.target.value as 'staff' | 'manajer')
                            }
                            className="flex h-9 w-full rounded-[8px] border border-input bg-background px-3 text-[13px] text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="staff">Staff</option>
                            <option value="manajer">Manajer</option>
                        </select>
                        {form.errors.role && (
                            <p className="text-xs text-destructive">{form.errors.role}</p>
                        )}
                    </div>

                    <div className="space-y-3 border-t border-border pt-3">
                        <div>
                            <SwitchToggle
                                id="edit-user-active"
                                checked={form.data.is_active}
                                onChange={(next) => form.setData('is_active', next)}
                                label="Akun aktif"
                                description="Nonaktif berarti tidak bisa masuk."
                            />
                            {form.errors.is_active && (
                                <p className="mt-1 text-xs text-destructive">
                                    {form.errors.is_active}
                                </p>
                            )}
                        </div>

                        <div>
                            <SwitchToggle
                                id="edit-user-admin"
                                checked={form.data.is_system_admin}
                                onChange={(next) => form.setData('is_system_admin', next)}
                                label="Admin sistem"
                                description="Akses penuh ke menu administrasi."
                            />
                            {form.errors.is_system_admin && (
                                <p className="mt-1 text-xs text-destructive">
                                    {form.errors.is_system_admin}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="border-t border-border pt-3">
                        <p className="text-[12.5px] font-semibold text-foreground">
                            Akses folder
                        </p>

                        {form.data.is_system_admin ? (
                            <p className="mt-1.5 text-[12px] text-muted-foreground">
                                Semua folder (Admin sistem)
                            </p>
                        ) : user.folderAccesses.length > 0 ? (
                            <div className="mt-1.5 space-y-1.5">
                                {user.folderAccesses.map((access) => (
                                    <div
                                        key={access.folderId}
                                        className="flex items-center justify-between gap-3 text-[12.5px]"
                                    >
                                        <span className="truncate text-foreground">
                                            {access.path}
                                        </span>
                                        <span className="shrink-0 font-medium text-muted-foreground">
                                            {access.role}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-1.5 text-[12px] text-muted-foreground">
                                Belum ada akses folder khusus.
                            </p>
                        )}
                    </div>

                    <div className="space-y-2 border-t border-border pt-3">
                        <button
                            type="button"
                            onClick={handleSendResetPassword}
                            disabled={sendingReset || form.processing}
                            className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[8px] border border-border bg-background px-4 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-sidebar disabled:opacity-60"
                        >
                            {sendingReset ? 'Mengirim...' : 'Kirim reset password'}
                        </button>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[8px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                        >
                            {form.processing ? 'Menyimpan...' : 'Simpan perubahan'}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CreateUserModal({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm({
        name: '',
        email: '',
        password: '',
        role: 'staff' as 'staff' | 'manajer',
        is_active: true,
        is_system_admin: false,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post('/admin/pengguna', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Pengguna ${form.data.name} berhasil ditambahkan.`);
                form.reset();
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto rounded-[16px] p-6 sm:max-w-[420px]">
                <DialogHeader className="text-left">
                    <DialogTitle className="text-[18px] font-bold tracking-[-0.01em] text-foreground">
                        Tambah Pengguna
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Buat akun baru untuk staf, manajer, atau admin sistem Filenta.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div>
                        <Label
                            htmlFor="create-user-name"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Nama
                        </Label>
                        <Input
                            id="create-user-name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder="Nama lengkap"
                            required
                            className="mt-2 h-11 rounded-[10px] text-[13.5px]"
                        />
                        {form.errors.name && (
                            <p className="mt-1.5 text-xs text-destructive">{form.errors.name}</p>
                        )}
                    </div>

                    <div>
                        <Label
                            htmlFor="create-user-email"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Email
                        </Label>
                        <Input
                            id="create-user-email"
                            type="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            placeholder="nama@perusahaan.co.id"
                            required
                            className="mt-2 h-11 rounded-[10px] text-[13.5px]"
                        />
                        {form.errors.email && (
                            <p className="mt-1.5 text-xs text-destructive">{form.errors.email}</p>
                        )}
                    </div>

                    <div>
                        <Label
                            htmlFor="create-user-password"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Password Awal
                        </Label>
                        <Input
                            id="create-user-password"
                            type="password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            placeholder="Minimal 8 karakter"
                            required
                            minLength={8}
                            className="mt-2 h-11 rounded-[10px] text-[13.5px]"
                        />
                        {form.errors.password && (
                            <p className="mt-1.5 text-xs text-destructive">{form.errors.password}</p>
                        )}
                    </div>

                    <div>
                        <Label
                            htmlFor="create-user-role"
                            className="text-[12.5px] font-medium text-muted-foreground"
                        >
                            Peran Dasar
                        </Label>
                        <select
                            id="create-user-role"
                            value={form.data.role}
                            onChange={(e) =>
                                form.setData('role', e.target.value as 'staff' | 'manajer')
                            }
                            className="mt-2 flex h-11 w-full rounded-[10px] border border-input bg-background px-3 text-[13.5px] text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="staff">Staff</option>
                            <option value="manajer">Manajer</option>
                        </select>
                        {form.errors.role && (
                            <p className="mt-1.5 text-xs text-destructive">{form.errors.role}</p>
                        )}
                    </div>

                    <div className="space-y-3 border-t border-border pt-4">
                        <SwitchToggle
                            id="create-user-active"
                            checked={form.data.is_active}
                            onChange={(next) => form.setData('is_active', next)}
                            label="Akun aktif"
                            description="Nonaktif berarti tidak bisa masuk."
                        />

                        <SwitchToggle
                            id="create-user-admin"
                            checked={form.data.is_system_admin}
                            onChange={(next) => form.setData('is_system_admin', next)}
                            label="Admin sistem"
                            description="Akses penuh ke menu administrasi."
                        />
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[9px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                        >
                            {form.processing ? 'Menyimpan...' : 'Simpan Pengguna'}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function UsersIndex({
    users,
    totalUsersCount,
    filters,
}: UsersPageProps) {
    const getInitials = useInitials();
    const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [createModalOpen, setCreateModalOpen] = useState(false);

    const applyFilter = (next: Partial<UsersPageProps['filters']>) => {
        router.get(
            '/admin/pengguna',
            {
                status: next.status ?? filters.status,
                admin: next.admin ?? filters.admin,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openUserDetail = (user: AdminUserItem) => {
        setSelectedUser(user);
        setDetailModalOpen(true);
    };

    return (
        <>
            <Head title="Pengguna" />

            <div className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-[12.5px] font-medium text-muted-foreground">
                            {totalUsersCount} pengguna terdaftar
                        </p>
                        <h1 className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-[26px]">
                            Pengguna
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={() => setCreateModalOpen(true)}
                        data-test="create-user-button"
                        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-[9px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Tambah Pengguna
                    </button>
                </div>

                <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-card">
                    {users.length > 0 ? (
                        users.map((user) => (
                            <div
                                key={user.id}
                                onClick={() => openUserDetail(user)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        openUserDetail(user);
                                    }
                                }}
                                data-test={`user-row-${user.id}`}
                                className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-sidebar/50 focus-visible:bg-sidebar/50 focus-visible:outline-none sm:px-5"
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                    <span
                                        className={cn(
                                            'flex size-10 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold',
                                            user.isActive
                                                ? 'bg-[#DCEAE3] text-primary dark:bg-primary/20 dark:text-emerald-300'
                                                : 'bg-[#EEF2F0] text-muted-foreground dark:bg-muted',
                                        )}
                                    >
                                        {getInitials(user.name)}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p
                                                className={cn(
                                                    'truncate text-[14px] font-semibold',
                                                    user.isActive
                                                        ? 'text-foreground'
                                                        : 'text-muted-foreground',
                                                )}
                                            >
                                                {user.name}
                                            </p>

                                            {user.isSystemAdmin && (
                                                <span className="inline-flex items-center rounded-[6px] bg-[#E3EFFC] px-2 py-0.5 text-[11px] font-semibold text-[#1D63B8] dark:bg-sky-950/60 dark:text-sky-300">
                                                    Admin sistem
                                                </span>
                                            )}

                                            {!user.isSystemAdmin && user.role === 'manajer' && (
                                                <span className="inline-flex items-center rounded-[6px] bg-[#EEF2F0] px-2 py-0.5 text-[11px] font-semibold text-[#606C66] dark:bg-muted dark:text-muted-foreground">
                                                    Manajer
                                                </span>
                                            )}
                                        </div>

                                        <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                            {user.email}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-3 sm:gap-6">
                                    <span className="hidden text-[13px] text-muted-foreground sm:inline">
                                        {user.isSystemAdmin
                                            ? 'Semua folder'
                                            : `${user.folderCount} folder`}
                                    </span>

                                    <span
                                        className={cn(
                                            'inline-flex min-w-[64px] items-center justify-center rounded-[7px] px-2.5 py-1 text-[12px] font-semibold',
                                            user.isActive
                                                ? 'bg-[#E4F3EC] text-[#1A7A58] dark:bg-emerald-950/50 dark:text-emerald-300'
                                                : 'bg-[#EEF2F0] text-[#6E7772] dark:bg-muted dark:text-muted-foreground',
                                        )}
                                    >
                                        {user.isActive ? 'Aktif' : 'Nonaktif'}
                                    </span>

                                    <button
                                        type="button"
                                        aria-label={`Detail ${user.name}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            openUserDetail(user);
                                        }}
                                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors hover:bg-sidebar hover:text-foreground"
                                    >
                                        <MoreHorizontal className="size-4" />
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                            Tidak ada pengguna yang sesuai dengan filter.
                        </div>
                    )}
                </div>
            </div>

            <UserDetailModal
                user={selectedUser}
                open={detailModalOpen}
                onOpenChange={setDetailModalOpen}
            />

            <CreateUserModal
                open={createModalOpen}
                onOpenChange={setCreateModalOpen}
            />
        </>
    );
}
