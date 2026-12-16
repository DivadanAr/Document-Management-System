<?php

namespace App\Support;

use App\Models\User;

class NavigationMenu
{
    /**
     * Centralized navigation menu definition and role-based filtering.
     *
     * @return array<int, array{
     *     key: string,
     *     title: string,
     *     href: string,
     *     icon: string,
     *     badge?: int,
     *     roles: array<int, string>,
     * }>
     */
    public static function definitions(User $user): array
    {
        return [
            [
                'key' => 'dashboard',
                'title' => 'Dashboard',
                'href' => route('dashboard', absolute: false),
                'icon' => 'layout-grid',
                'roles' => ['admin', 'manajer'],
            ],
            [
                'key' => 'documents',
                'title' => 'Dokumen',
                'href' => route('documents.index', absolute: false),
                'icon' => 'folder',
                'roles' => ['staff'],
            ],
            [
                'key' => 'folders',
                'title' => 'Folder',
                'href' => $user->isAdmin()
                    ? route('admin.folder-access.index', absolute: false)
                    : route('folders.index', absolute: false),
                'icon' => 'folder-open',
                'roles' => ['staff'],
            ],
            [
                'key' => 'review-queue',
                'title' => 'Antrian Review',
                'href' => route('reviews.index', absolute: false),
                'icon' => 'square-check',
                'badge' => $user->pendingReviewCount(),
                'roles' => ['manajer'],
            ],
            [
                'key' => 'users',
                'title' => 'Pengguna',
                'href' => route('admin.users.index', absolute: false),
                'icon' => 'users',
                'roles' => ['admin'],
            ],
            [
                'key' => 'tags',
                'title' => 'Master Tag',
                'href' => route('admin.tags.index', absolute: false),
                'icon' => 'tag',
                'roles' => ['admin'],
            ],
            // [
            //     'key' => 'folder-access',
            //     'title' => 'Folder & Akses',
            //     'href' => route('admin.folder-access.index', absolute: false),
            //     'icon' => 'shield',
            //     'roles' => ['admin'],
            // ],
            [
                'key' => 'trash',
                'title' => 'Trash',
                'href' => route('admin.trash.index', absolute: false),
                'icon' => 'trash-2',
                'roles' => ['admin'],
            ],
            [
                'key' => 'audit-logs',
                'title' => 'Audit Log',
                'href' => route('admin.audit-logs.index', absolute: false),
                'icon' => 'align-left',
                'roles' => ['admin'],
            ],
            [
                'key' => 'notifications',
                'title' => 'Notifikasi',
                'href' => route('notifications.index', absolute: false),
                'icon' => 'bell',
                'badge' => $user->unreadNotificationsCount(),
                'roles' => ['staff'],
            ],
        ];
    }

    /**
     * Build the menu list visible to the given user.
     *
     * @return array<int, array{
     *     key: string,
     *     title: string,
     *     href: string,
     *     icon: string,
     *     badge?: int,
     * }>
     */
    public static function forUser(User $user): array
    {
        return array_values(array_map(
            static fn (array $item): array => array_filter([
                'key' => $item['key'],
                'title' => $item['title'],
                'href' => $item['href'],
                'icon' => $item['icon'],
                'badge' => $item['badge'] ?? null,
            ], static fn (mixed $value): bool => $value !== null),
            array_filter(
                self::definitions($user),
                static fn (array $item): bool => $user->hasAnyRole($item['roles']),
            ),
        ));
    }
}
