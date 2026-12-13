import type { Auth } from '@/types/auth';
import type { SidebarNavItem } from '@/types/navigation';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            navigation: SidebarNavItem[];
            unreadNotificationsCount: number;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
