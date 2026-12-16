export type FolderAccessItem = {
    id: number;
    userId: number;
    userName: string;
    userEmail: string;
    role: 'contributor' | 'reviewer';
};

export type FolderBreadcrumb = {
    id: number;
    name: string;
};

export type FolderItem = {
    id: number;
    parentId: number | null;
    parentName: string | null;
    name: string;
    path: string;
    creatorName: string;
    createdAt: string;
    documentCount: number;
    subfolderCount: number;
    accesses: FolderAccessItem[];
};

export type AssignableUserItem = {
    id: number;
    name: string;
    email: string;
    role: 'staff' | 'manajer';
};
