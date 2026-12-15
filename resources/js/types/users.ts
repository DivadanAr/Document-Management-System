export type UserFolderAccessItem = {
    folderId: number;
    path: string;
    role: 'Staff' | 'Manajer';
};

export type AdminUserItem = {
    id: number;
    name: string;
    email: string;
    role: 'staff' | 'manajer';
    isSystemAdmin: boolean;
    isActive: boolean;
    lastLoginAt: string | null;
    folderCount: number;
    folderAccesses: UserFolderAccessItem[];
};
