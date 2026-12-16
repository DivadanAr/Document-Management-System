<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\Folder;
use App\Models\User;
use App\Support\AccessControl;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $isAdmin = $user?->isAdmin() ?? false;
        $isManajer = $user?->isManajer() ?? false;

        if (! $isAdmin && ! $isManajer) {
            return redirect()->route('documents.index');
        }

        return Inertia::render('dashboard', [
            'adminDashboard' => $isAdmin
                ? $this->buildAdminDashboardData()
                : null,
            'managerDashboard' => ! $isAdmin && $isManajer
                ? $this->buildManagerDashboardData($user)
                : null,
        ]);
    }

    /**
     * @return array{
     *     stats: array{
     *         activeUsersCount: int,
     *         inactiveUsersCount: int,
     *         pendingReviewCount: int,
     *         trashCount: int,
     *     },
     *     attention: array{
     *         stalePendingReviewCount: int,
     *         neverLoggedInUsersCount: int,
     *         trashCount: int,
     *     },
     *     recentActivities: array<int, array{
     *         id: int,
     *         actorName: string,
     *         description: string,
     *         timestamp: string,
     *         ipAddress: string|null,
     *     }>,
     * }
     */
    private function buildAdminDashboardData(): array
    {
        $activeUsersCount = User::query()->where('is_active', true)->count();
        $inactiveUsersCount = User::query()->where('is_active', false)->count();

        $pendingReviewCount = DB::table('documents')
            ->whereNull('deleted_at')
            ->where('status', 'pending_review')
            ->count();

        $trashCount = DB::table('documents')
            ->whereNotNull('deleted_at')
            ->count();

        $stalePendingReviewCount = DB::table('documents')
            ->whereNull('deleted_at')
            ->where('status', 'pending_review')
            ->where('updated_at', '<=', now()->subDays(3))
            ->count();

        $neverLoggedInUsersCount = User::query()
            ->where('is_active', true)
            ->whereNotExists(function ($query) {
                $query->select(DB::raw(1))
                    ->from('audit_logs')
                    ->whereColumn('audit_logs.user_id', 'users.id')
                    ->whereIn('audit_logs.action', ['login', 'user.login', 'auth.login']);
            })
            ->count();

        $recentActivities = DB::table('audit_logs')
            ->leftJoin('users', 'audit_logs.user_id', '=', 'users.id')
            ->select([
                'audit_logs.id',
                'audit_logs.action',
                'audit_logs.entity_type',
                'audit_logs.ip_address',
                'audit_logs.details',
                'audit_logs.created_at',
                'users.name as user_name',
            ])
            ->orderByDesc('audit_logs.created_at')
            ->orderByDesc('audit_logs.id')
            ->limit(6)
            ->get()
            ->map(function (object $log): array {
                $actorName = is_string($log->user_name) && $log->user_name !== ''
                    ? $log->user_name
                    : 'Sistem';

                $details = is_string($log->details)
                    ? json_decode($log->details, true)
                    : (is_array($log->details) ? $log->details : []);

                $details = is_array($details) ? $details : [];

                return [
                    'id' => (int) $log->id,
                    'actorName' => $actorName,
                    'description' => $this->formatActivityDescription(
                        $actorName,
                        (string) $log->action,
                        $details,
                    ),
                    'timestamp' => $this->formatIndonesianTimestamp($log->created_at),
                    'ipAddress' => is_string($log->ip_address) ? $log->ip_address : null,
                ];
            })
            ->all();

        return [
            'stats' => [
                'activeUsersCount' => $activeUsersCount,
                'inactiveUsersCount' => $inactiveUsersCount,
                'pendingReviewCount' => $pendingReviewCount,
                'trashCount' => $trashCount,
            ],
            'attention' => [
                'stalePendingReviewCount' => $stalePendingReviewCount,
                'neverLoggedInUsersCount' => $neverLoggedInUsersCount,
                'trashCount' => $trashCount,
            ],
            'recentActivities' => $recentActivities,
        ];
    }

    /**
     * @param  array<string, mixed>  $details
     */
    private function formatActivityDescription(string $actorName, string $action, array $details): string
    {
        if (isset($details['description']) && is_string($details['description']) && $details['description'] !== '') {
            return $details['description'];
        }

        $target = isset($details['title']) && is_string($details['title'])
            ? $details['title']
            : (isset($details['target_name']) && is_string($details['target_name'])
                ? $details['target_name']
                : null);

        $version = isset($details['version']) && is_string($details['version'])
            ? " ({$details['version']})"
            : '';

        return match ($action) {
            'login', 'user.login', 'auth.login' => "{$actorName} login berhasil",
            'document.upload', 'document.version.upload' => $target
                ? "{$actorName} mengunggah revisi {$target}{$version}"
                : "{$actorName} mengunggah dokumen baru{$version}",
            'document.reject' => $target
                ? "{$actorName} menolak {$target}"
                : "{$actorName} menolak dokumen",
            'document.approve' => $target
                ? "{$actorName} menyetujui {$target}"
                : "{$actorName} menyetujui dokumen",
            'document.download' => $target
                ? "{$actorName} mengunduh {$target}"
                : "{$actorName} mengunduh dokumen",
            'folder_access.update', 'access.update' => $target
                ? "{$actorName} mengubah peran {$target}"
                : "{$actorName} mengubah hak akses folder",
            'user.deactivate' => $target
                ? "{$actorName} menonaktifkan akun {$target}"
                : "{$actorName} menonaktifkan akun pengguna",
            'user.activate' => $target
                ? "{$actorName} mengaktifkan akun {$target}"
                : "{$actorName} mengaktifkan akun pengguna",
            default => "{$actorName} melakukan aktivitas {$action}",
        };
    }

    private function formatIndonesianTimestamp(mixed $timestamp): string
    {
        if ($timestamp === null) {
            return '-';
        }

        return Carbon::parse((string) $timestamp)
            ->locale('id')
            ->translatedFormat('j M Y, H:i');
    }

    /**
     * @return array{
     *     stats: array{
     *         pendingReviewCount: int,
     *         approvedCount: int,
     *         rejectedCount: int,
     *         stalePendingReviewCount: int,
     *     },
     *     attention: array{
     *         stalePendingReviewCount: int,
     *         accessibleFoldersCount: int,
     *         unreadNotificationsCount: int,
     *     },
     *     pendingDocuments: list<array{
     *         id: int,
     *         title: string,
     *         version: string,
     *         submitterName: string,
     *         folderPath: string,
     *         submittedAtLabel: string,
     *         isOverdue: bool,
     *     }>,
     * }
     */
    private function buildManagerDashboardData(User $user): array
    {
        $allFolders = Folder::query()
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $reviewerFolderIds = AccessControl::reviewerFolderIds($user, $allFolders);
        $accessibleFolderIds = AccessControl::accessibleFolderIds($user, $allFolders);

        $pendingQuery = Document::query()
            ->with(['creator:id,name', 'folder:id,parent_id,name'])
            ->where('status', 'pending_review');

        AccessControl::applyReviewerDocumentFilter($pendingQuery, $user, $reviewerFolderIds);

        $pendingReviewCount = (clone $pendingQuery)->count();
        $stalePendingReviewCount = (clone $pendingQuery)
            ->where('updated_at', '<=', now()->subDays(3))
            ->count();

        $approvedCount = DB::table('document_approvals')
            ->where('reviewer_id', $user->id)
            ->where('decision', 'approved')
            ->count();

        $rejectedCount = DB::table('document_approvals')
            ->where('reviewer_id', $user->id)
            ->where('decision', 'rejected')
            ->count();

        $docs = (clone $pendingQuery)
            ->orderBy('updated_at')
            ->orderBy('id')
            ->limit(6)
            ->get();

        $docIds = $docs->pluck('id')->all();
        $versionIds = $docs->pluck('current_version_id')->filter()->unique()->values()->all();

        $versions = $versionIds === []
            ? collect()
            : DB::table('document_versions')
                ->whereIn('id', $versionIds)
                ->get(['id', 'version_number'])
                ->keyBy('id');

        $pendingApprovals = $docIds === []
            ? collect()
            : DB::table('document_approvals')
                ->whereIn('document_id', $docIds)
                ->where('decision', 'pending')
                ->orderByDesc('id')
                ->get()
                ->unique('document_id')
                ->keyBy('document_id');

        $submitterIds = $pendingApprovals->pluck('submitted_by')->filter()->unique()->values()->all();
        $submitters = $submitterIds === []
            ? collect()
            : User::query()->whereIn('id', $submitterIds)->get(['id', 'name'])->keyBy('id');

        $now = now();

        $pendingDocuments = $docs->map(function (Document $doc) use ($allFolders, $versions, $pendingApprovals, $submitters, $now): array {
            $version = $doc->current_version_id
                ? $versions->get($doc->current_version_id)
                : null;

            $approval = $pendingApprovals->get($doc->id);
            $submittedAt = $approval?->created_at
                ? Carbon::parse($approval->created_at)
                : Carbon::parse($doc->updated_at ?? $doc->created_at);

            $submitterName = $approval && $submitters->has($approval->submitted_by)
                ? $submitters->get($approval->submitted_by)->name
                : ($doc->creator?->name ?? 'Pengguna');

            $folderPath = $doc->folder
                ? $this->resolveFolderPath($doc->folder, $allFolders)
                : 'Root';

            return [
                'id' => $doc->id,
                'title' => $doc->title,
                'version' => $version ? 'v'.$version->version_number : 'v1.0',
                'submitterName' => $submitterName,
                'folderPath' => $folderPath,
                'submittedAtLabel' => $submittedAt
                    ->locale('id')
                    ->translatedFormat('j M, H:i'),
                'isOverdue' => $submittedAt->diffInDays($now) > 3,
            ];
        })->values()->all();

        return [
            'stats' => [
                'pendingReviewCount' => $pendingReviewCount,
                'approvedCount' => $approvedCount,
                'rejectedCount' => $rejectedCount,
                'stalePendingReviewCount' => $stalePendingReviewCount,
            ],
            'attention' => [
                'stalePendingReviewCount' => $stalePendingReviewCount,
                'accessibleFoldersCount' => count($accessibleFolderIds),
                'unreadNotificationsCount' => $user->unreadNotificationsCount(),
            ],
            'pendingDocuments' => $pendingDocuments,
        ];
    }

    /**
     * @param  Collection<int, Folder>  $allFolders
     */
    private function resolveFolderPath(Folder $folder, Collection $allFolders): string
    {
        $trail = [];
        $current = $folder;
        $visited = [];

        while ($current !== null && ! in_array($current->id, $visited, true)) {
            $visited[] = $current->id;
            array_unshift($trail, $current->name);
            $current = $current->parent_id ? $allFolders->get($current->parent_id) : null;
        }

        return implode(' / ', $trail);
    }
}
