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
