import { useState } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({ children }: AppLayoutProps) {
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    return (
        <div className="min-h-dvh w-full overflow-x-hidden bg-background text-foreground">
            <div className="mx-auto flex min-h-dvh w-full max-w-[1600px] lg:gap-6 lg:p-4">
                <aside className="hidden w-[264px] shrink-0 lg:block">
                    <div className="sticky top-4 h-[calc(100dvh-2rem)] overflow-hidden rounded-[20px] border border-sidebar-border bg-sidebar">
                        <AppSidebar />
                    </div>
                </aside>

                <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                    <SheetContent
                        side="left"
                        className="w-[290px] max-w-[85vw] border-r border-sidebar-border bg-sidebar p-0 shadow-none"
                    >
                        <SheetHeader className="sr-only">
                            <SheetTitle>Navigasi</SheetTitle>
                            <SheetDescription>
                                Menu navigasi Filenta
                            </SheetDescription>
                        </SheetHeader>
                        <AppSidebar
                            onNavigate={() => setMobileNavOpen(false)}
                        />
                    </SheetContent>
                </Sheet>

                <div className="flex min-w-0 flex-1 flex-col">
                    <AppSidebarHeader
                        onOpenMobileNav={() => setMobileNavOpen(true)}
                    />
                    <main className="min-w-0 flex-1 px-4 py-6 lg:px-6">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
