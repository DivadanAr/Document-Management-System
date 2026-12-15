export type TrashedDocumentItem = {
    id: number;
    title: string;
    version: string;
    deletedAt: string;
    deletedBy: string;
    folderName: string;
};

export type TrashedFolderItem = {
    id: number;
    name: string;
    deletedAt: string;
    deletedBy: string;
    parentName: string;
};
