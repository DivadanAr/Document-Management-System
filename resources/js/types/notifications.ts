export type NotificationItem = {
    id: number;
    type: string;
    category: 'review' | 'access' | 'other';
    title: string;
    message: string;
    documentId: number | null;
    isRead: boolean;
    timeLabel: string;
};
