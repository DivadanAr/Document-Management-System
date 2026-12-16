import { Head, usePage } from '@inertiajs/react';
import { AdminDashboard } from '@/components/admin-dashboard';
import { ManagerDashboard } from '@/components/manager-dashboard';
import type { AdminDashboardData, ManagerDashboardData } from '@/types';

type DashboardPageProps = {
    adminDashboard: AdminDashboardData | null;
    managerDashboard: ManagerDashboardData | null;
};

export default function Dashboard({
    adminDashboard,
    managerDashboard,
}: DashboardPageProps) {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Dashboard" />
            {adminDashboard ? (
                <AdminDashboard
                    userName={auth.user.name}
                    data={adminDashboard}
                />
            ) : managerDashboard ? (
                <ManagerDashboard
                    userName={auth.user.name}
                    data={managerDashboard}
                />
            ) : (
                <div className="rounded-[10px] border border-border bg-card p-6 sm:p-8">
                    <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                        Dashboard
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Halaman ini segera dibuat
                    </p>
                </div>
            )}
        </>
    );
}
