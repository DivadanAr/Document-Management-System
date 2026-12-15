export type DocumentTagBadge = {
    id: number;
    name: string;
    colorHex: string;
};

export type DocumentItem = {
    id: number;
    documentNumber: string;
    title: string;
    description: string | null;
    status: 'draft' | 'pending_review' | 'approved' | 'rejected';
    version: string;
    hasFile: boolean;
    hasOcr: boolean;
    folderId: number;
    folderName: string;
    ownerName: string;
    dateLabel: string;
    tags: DocumentTagBadge[];
};

export type DocumentDetailFile = {
    name: string;
    size: number;
    mimeType: string;
    pageCount: number | null;
    exists: boolean;
    previewUrl: string | null;
    downloadUrl: string | null;
    ocrText: string | null;
    ocrStatus: 'none' | 'completed' | 'failed';
    ocrLanguage: string | null;
};

export type DocumentDetail = {
    id: number;
    documentNumber: string;
    title: string;
    description: string | null;
    status: 'draft' | 'pending_review' | 'approved' | 'rejected';
    version: string;
    folderId: number;
    folderName: string;
    folderPath: string;
    breadcrumbs: DocumentBreadcrumb[];
    ownerName: string;
    createdAtLabel: string;
    updatedAtLabel: string;
    inheritPermissions: boolean;
    accessLabel: string;
    tags: DocumentTagBadge[];
    file: DocumentDetailFile | null;
};

export type DocumentFolderNode = {
    id: number;
    name: string;
    documentCount: number;
    children: DocumentFolderNode[];
};

export type DocumentBreadcrumb = {
    id: number;
    name: string;
};

export type DocumentOption = {
    value: string;
    label: string;
};

export type DocumentFilters = {
    folder: string;
    status: string;
    tag: string;
    owner: string;
    range: string;
};
