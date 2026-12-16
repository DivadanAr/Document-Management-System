export type DashboardActivityItem = {
    id: number;
    actorName: string;
    description: string;
    timestamp: string;
    ipAddress: string | null;
};

export type AdminDashboardData = {
    stats: {
        activeUsersCount: number;
        inactiveUsersCount: number;
        pendingReviewCount: number;
        trashCount: number;
    };
    attention: {
        stalePendingReviewCount: number;
        neverLoggedInUsersCount: number;
        trashCount: number;
    };
    recentActivities: DashboardActivityItem[];
};

export type ManagerPendingDocumentItem = {
    id: number;
    title: string;
    version: string;
    submitterName: string;
    folderPath: string;
    submittedAtLabel: string;
    isOverdue: boolean;
};

export type ManagerDashboardData = {
    stats: {
        pendingReviewCount: number;
        approvedCount: number;
        rejectedCount: number;
        stalePendingReviewCount: number;
    };
    attention: {
        stalePendingReviewCount: number;
        accessibleFoldersCount: number;
        unreadNotificationsCount: number;
    };
    pendingDocuments: ManagerPendingDocumentItem[];
};
