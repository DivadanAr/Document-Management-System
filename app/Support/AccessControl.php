<?php

namespace App\Support;

use App\Models\Document;
use App\Models\Folder;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AccessControl
{
    /**
     * Resolve all folder IDs the user has access to (direct or inherited from ancestors).
     *
     * @param  Collection<int, Folder>  $allFolders
     * @return array<int, true>
     */
    public static function accessibleFolderIds(User $user, Collection $allFolders): array
    {
        if ($user->isAdmin()) {
            $all = [];
            foreach ($allFolders->keys() as $id) {
                $all[(int) $id] = true;
            }

            return $all;
        }

        $directIds = DB::table('folder_access')
            ->where('user_id', $user->id)
            ->pluck('folder_id')
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();

        if ($directIds === []) {
            return [];
        }

        $childrenMap = [];
        foreach ($allFolders as $folder) {
            if ($folder->parent_id !== null) {
                $childrenMap[(int) $folder->parent_id][] = (int) $folder->id;
            }
        }

        $accessible = [];
        $queue = $directIds;

        while ($queue !== []) {
            $currentId = array_pop($queue);
            if (isset($accessible[$currentId]) || ! $allFolders->has($currentId)) {
                continue;
            }

            $accessible[$currentId] = true;

            foreach ($childrenMap[$currentId] ?? [] as $childId) {
                if (! isset($accessible[$childId])) {
                    $queue[] = $childId;
                }
            }
        }

        return $accessible;
    }

    /**
     * Resolve folder IDs visible for navigation (accessible folders plus their ancestors).
     *
     * @param  Collection<int, Folder>  $allFolders
     * @param  array<int, true>|null  $accessibleFolderIds
     * @return array<int, true>
     */
    public static function navigableFolderIds(
        User $user,
        Collection $allFolders,
        ?array $accessibleFolderIds = null,
    ): array {
        $accessible = $accessibleFolderIds ?? self::accessibleFolderIds($user, $allFolders);

        if ($user->isAdmin()) {
            return $accessible;
        }

        $navigable = [];

        foreach (array_keys($accessible) as $folderId) {
            $current = $allFolders->get($folderId);
            $visited = [];

            while ($current !== null && ! isset($visited[$current->id])) {
                $visited[$current->id] = true;
                $navigable[(int) $current->id] = true;
                $current = $current->parent_id ? $allFolders->get($current->parent_id) : null;
            }
        }

        return $navigable;
    }

    /**
     * @param  Collection<int, Folder>|null  $allFolders
     */
    public static function canAccessFolder(User $user, int $folderId, ?Collection $allFolders = null): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        $folders = $allFolders ?? Folder::query()->get(['id', 'parent_id'])->keyBy('id');
        $accessible = self::accessibleFolderIds($user, $folders);

        return isset($accessible[$folderId]);
    }

    /**
     * @param  Collection<int, Folder>|null  $allFolders
     */
    public static function canViewFolderNode(User $user, int $folderId, ?Collection $allFolders = null): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        $folders = $allFolders ?? Folder::query()->get(['id', 'parent_id'])->keyBy('id');
        $navigable = self::navigableFolderIds($user, $folders);

        return isset($navigable[$folderId]);
    }

    /**
     * Filter documents to those the user created, has direct document_access for,
     * or inherits via 'reviewer' folder access. Contributors only see their own uploads.
     *
     * @param  Builder<Document>|\Illuminate\Database\Query\Builder  $query
     * @param  array<int, true>  $reviewerFolderIds
     */
    public static function applyDocumentAccessFilter(
        Builder|\Illuminate\Database\Query\Builder $query,
        User $user,
        array $reviewerFolderIds,
        string $table = 'documents',
    ): void {
        if ($user->isAdmin()) {
            return;
        }

        $folderIds = array_keys($reviewerFolderIds);

        $query->where(function ($q) use ($user, $folderIds, $table): void {
            $q->where("{$table}.created_by", $user->id)
                ->orWhereExists(function ($sub) use ($user, $table): void {
                    $sub->select(DB::raw(1))
                        ->from('document_access')
                        ->whereColumn('document_access.document_id', "{$table}.id")
                        ->where('document_access.user_id', $user->id);
                });

            if ($folderIds !== []) {
                $q->orWhere(function ($inherited) use ($folderIds, $table): void {
                    $inherited->where("{$table}.inherit_permissions", true)
                        ->whereIn("{$table}.folder_id", $folderIds);
                });
            }
        });
    }

    /**
     * @param  Collection<int, Folder>|null  $allFolders
     */
    public static function canAccessDocument(User $user, Document $document, ?Collection $allFolders = null): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        if ((int) $document->created_by === (int) $user->id) {
            return true;
        }

        $hasDirectAccess = DB::table('document_access')
            ->where('document_id', $document->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($hasDirectAccess) {
            return true;
        }

        if ($document->inherit_permissions) {
            $folders = $allFolders ?? Folder::query()->get(['id', 'parent_id'])->keyBy('id');
            $reviewerFolders = self::reviewerFolderIds($user, $folders);

            return isset($reviewerFolders[(int) $document->folder_id]);
        }

        return false;
    }

    /**
     * Resolve all folder IDs where the user holds the 'reviewer' access role (direct or inherited).
     *
     * @param  Collection<int, Folder>  $allFolders
     * @return array<int, true>
     */
    public static function reviewerFolderIds(User $user, Collection $allFolders): array
    {
        if ($user->isAdmin()) {
            $all = [];
            foreach ($allFolders->keys() as $id) {
                $all[(int) $id] = true;
            }

            return $all;
        }

        $directIds = DB::table('folder_access')
            ->where('user_id', $user->id)
            ->where('role', 'reviewer')
            ->pluck('folder_id')
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();

        if ($directIds === []) {
            return [];
        }

        $childrenMap = [];
        foreach ($allFolders as $folder) {
            if ($folder->parent_id !== null) {
                $childrenMap[(int) $folder->parent_id][] = (int) $folder->id;
            }
        }

        $reviewerFolders = [];
        $queue = $directIds;

        while ($queue !== []) {
            $currentId = array_pop($queue);
            if (isset($reviewerFolders[$currentId]) || ! $allFolders->has($currentId)) {
                continue;
            }

            $reviewerFolders[$currentId] = true;

            foreach ($childrenMap[$currentId] ?? [] as $childId) {
                if (! isset($reviewerFolders[$childId])) {
                    $queue[] = $childId;
                }
            }
        }

        return $reviewerFolders;
    }

    /**
     * @param  Builder<Document>|\Illuminate\Database\Query\Builder  $query
     * @param  array<int, true>  $reviewerFolderIds
     */
    public static function applyReviewerDocumentFilter(
        Builder|\Illuminate\Database\Query\Builder $query,
        User $user,
        array $reviewerFolderIds,
        string $table = 'documents',
    ): void {
        if ($user->isAdmin()) {
            return;
        }

        $folderIds = array_keys($reviewerFolderIds);

        $query->where(function ($q) use ($user, $folderIds, $table): void {
            $q->whereExists(function ($sub) use ($user, $table): void {
                $sub->select(DB::raw(1))
                    ->from('document_access')
                    ->whereColumn('document_access.document_id', "{$table}.id")
                    ->where('document_access.user_id', $user->id)
                    ->where('document_access.role', 'reviewer');
            });

            if ($folderIds !== []) {
                $q->orWhere(function ($inherited) use ($folderIds, $table): void {
                    $inherited->where("{$table}.inherit_permissions", true)
                        ->whereIn("{$table}.folder_id", $folderIds);
                });
            }
        });
    }

    /**
     * @param  Collection<int, Folder>|null  $allFolders
     */
    public static function canReviewDocument(User $user, Document $document, ?Collection $allFolders = null): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        $hasDirectReviewer = DB::table('document_access')
            ->where('document_id', $document->id)
            ->where('user_id', $user->id)
            ->where('role', 'reviewer')
            ->exists();

        if ($hasDirectReviewer) {
            return true;
        }

        if ($document->inherit_permissions) {
            $folders = $allFolders ?? Folder::query()->get(['id', 'parent_id'])->keyBy('id');
            $reviewerFolders = self::reviewerFolderIds($user, $folders);

            return isset($reviewerFolders[(int) $document->folder_id]);
        }

        return false;
    }

    /**
     * Resolve all active user IDs who hold the 'reviewer' role for the given document.
     *
     * @return list<int>
     */
    public static function reviewerUserIdsForDocument(Document $document): array
    {
        $directReviewerIds = DB::table('document_access')
            ->join('users', 'document_access.user_id', '=', 'users.id')
            ->where('document_access.document_id', $document->id)
            ->where('document_access.role', 'reviewer')
            ->where('users.is_active', true)
            ->pluck('document_access.user_id')
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();

        $folderReviewerIds = [];

        if ($document->inherit_permissions && $document->folder_id !== null) {
            $allFolders = Folder::query()->get(['id', 'parent_id'])->keyBy('id');
            $ancestorIds = [];
            $current = $allFolders->get((int) $document->folder_id);
            $visited = [];

            while ($current !== null && ! isset($visited[$current->id])) {
                $visited[$current->id] = true;
                $ancestorIds[] = (int) $current->id;
                $current = $current->parent_id ? $allFolders->get($current->parent_id) : null;
            }

            if ($ancestorIds !== []) {
                $folderReviewerIds = DB::table('folder_access')
                    ->join('users', 'folder_access.user_id', '=', 'users.id')
                    ->whereIn('folder_access.folder_id', $ancestorIds)
                    ->where('folder_access.role', 'reviewer')
                    ->where('users.is_active', true)
                    ->pluck('folder_access.user_id')
                    ->map(static fn (mixed $id): int => (int) $id)
                    ->all();
            }
        }

        return array_values(array_unique(array_merge($directReviewerIds, $folderReviewerIds)));
    }

    /**
     * Send a notification to all reviewers of a document (excluding the actor).
     */
    public static function notifyDocumentReviewers(
        Document $document,
        User $actor,
        string $type,
        string $title,
        string $message,
    ): void {
        $recipientIds = array_values(array_filter(
            self::reviewerUserIdsForDocument($document),
            static fn (int $userId): bool => $userId !== (int) $actor->id,
        ));

        if ($recipientIds === []) {
            return;
        }

        $now = now();
        $rows = array_map(static fn (int $userId): array => [
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'document_id' => $document->id,
            'is_read' => false,
            'created_at' => $now,
        ], $recipientIds);

        DB::table('notifications')->insert($rows);
    }
}
