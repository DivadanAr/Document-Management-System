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
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $sort = $request->string('sort')->toString() === 'newest' ? 'newest' : 'oldest';
        $folderFilter = $request->string('folder')->toString() ?: 'all';
        $submitterFilter = $request->string('submitter')->toString() ?: 'all';

        $allFolders = Folder::query()
            ->orderBy('name')
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $reviewerFolderIds = AccessControl::reviewerFolderIds($user, $allFolders);

        $baseQuery = Document::query()
            ->with(['creator:id,name', 'folder:id,parent_id,name'])
            ->where('status', 'pending_review');

        AccessControl::applyReviewerDocumentFilter($baseQuery, $user, $reviewerFolderIds);

        // Build filter options from all pending documents for this reviewer
        $allPendingDocs = (clone $baseQuery)->get();
        $totalPendingCount = $allPendingDocs->count();

        $folderOptions = $allPendingDocs
            ->pluck('folder')
            ->filter()
            ->unique('id')
            ->map(fn (Folder $folder): array => [
                'value' => (string) $folder->id,
                'label' => $this->resolveFolderPath($folder, $allFolders),
            ])
            ->sortBy('label')
            ->values()
            ->all();

        $submitterOptions = $allPendingDocs
            ->pluck('creator')
            ->filter()
            ->unique('id')
            ->map(fn (User $creator): array => [
                'value' => (string) $creator->id,
                'label' => $creator->name,
            ])
            ->sortBy('label')
            ->values()
            ->all();

        // Apply active filters
        if ($folderFilter !== 'all' && is_numeric($folderFilter)) {
            $selectedFolderId = (int) $folderFilter;
            if ($allFolders->has($selectedFolderId)) {
                $descendantIds = $this->collectDescendantIds($selectedFolderId, $allFolders);
                $baseQuery->whereIn('folder_id', $descendantIds);
            }
        }

        if ($submitterFilter !== 'all' && is_numeric($submitterFilter)) {
            $baseQuery->where('created_by', (int) $submitterFilter);
        }

        if ($sort === 'newest') {
            $baseQuery->orderByDesc('updated_at')->orderByDesc('id');
        } else {
            $baseQuery->orderBy('updated_at')->orderBy('id');
        }

        $docs = $baseQuery->get();
        $docIds = $docs->pluck('id')->all();

        $versionIds = $docs->pluck('current_version_id')->filter()->unique()->values()->all();
        $versions = $versionIds === []
            ? collect()
            : DB::table('document_versions')
                ->whereIn('id', $versionIds)
                ->get(['id', 'version_number', 'file_name', 'file_path'])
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

        $items = $docs->map(function (Document $doc) use ($allFolders, $versions, $pendingApprovals, $submitters, $now): array {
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
                'documentNumber' => $doc->document_number,
                'title' => $doc->title,
                'version' => $version ? 'v'.$version->version_number : 'v1.0',
                'submitterName' => $submitterName,
                'folderId' => $doc->folder_id,
                'folderPath' => $folderPath,
                'submittedAtLabel' => $submittedAt
                    ->locale('id')
                    ->translatedFormat('j M, H:i'),
                'isOverdue' => $submittedAt->diffInDays($now) > 3,
                'hasFile' => $version !== null && ! empty($version->file_path),
            ];
        })->values()->all();

        return Inertia::render('reviews/index', [
            'reviews' => $items,
            'totalPendingCount' => $totalPendingCount,
            'filters' => [
                'sort' => $sort,
                'folder' => $folderFilter,
                'submitter' => $submitterFilter,
            ],
            'folderOptions' => $folderOptions,
            'submitterOptions' => $submitterOptions,
        ]);
    }

    public function show(Request $request, Document $document): Response
    {
        /** @var User $user */
        $user = $request->user();

        if (! AccessControl::canReviewDocument($user, $document)) {
            abort(403, 'Anda tidak memiliki hak akses Reviewer untuk dokumen ini.');
        }

        $document->load(['creator:id,name', 'folder:id,parent_id,name']);

        $allFolders = Folder::query()
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $folder = $document->folder;
        $breadcrumbs = $folder ? $this->buildBreadcrumbs($folder, $allFolders) : [];
        $folderPath = $folder ? $this->resolveFolderPath($folder, $allFolders) : 'Root';

        $allVersions = DB::table('document_versions')
            ->leftJoin('users', 'document_versions.uploaded_by', '=', 'users.id')
            ->where('document_versions.document_id', $document->id)
            ->orderByDesc('document_versions.id')
            ->get([
                'document_versions.*',
                'users.name as uploader_name',
            ]);

        $version = $document->current_version_id
            ? $allVersions->firstWhere('id', $document->current_version_id)
            : $allVersions->first();

        $tags = DB::table('document_tags')
            ->join('tags', 'document_tags.tag_id', '=', 'tags.id')
            ->where('document_tags.document_id', $document->id)
            ->select('tags.id', 'tags.name', 'tags.color_hex')
            ->orderBy('tags.name')
            ->get()
            ->map(fn (object $tag): array => [
                'id' => (int) $tag->id,
                'name' => (string) $tag->name,
                'colorHex' => strtoupper((string) $tag->color_hex),
            ])
            ->values()
            ->all();

        $mappedVersions = $allVersions->map(function (object $ver) use ($document): array {
            $verExists = ! empty($ver->file_path) && \Illuminate\Support\Facades\Storage::disk('local')->exists($ver->file_path);

            return [
                'id' => (int) $ver->id,
                'versionNumber' => (string) $ver->version_number,
                'label' => 'v'.$ver->version_number,
                'isCurrent' => (int) $ver->id === (int) $document->current_version_id,
                'fileName' => (string) $ver->file_name,
                'fileSize' => (int) $ver->file_size,
                'mimeType' => (string) $ver->mime_type,
                'pageCount' => $ver->page_count !== null ? (int) $ver->page_count : null,
                'changeNotes' => $ver->change_notes !== null ? (string) $ver->change_notes : null,
                'uploadedByName' => (string) ($ver->uploader_name ?? 'Pengguna'),
                'createdAtLabel' => Carbon::parse($ver->created_at)
                    ->locale('id')
                    ->translatedFormat('j M Y, H:i'),
                'exists' => $verExists,
                'previewUrl' => $verExists ? route('documents.preview', ['document' => $document, 'v' => $ver->id]) : null,
                'downloadUrl' => $verExists ? route('documents.download', ['document' => $document, 'v' => $ver->id]) : null,
                'ocrText' => $ver->ocr_text !== null ? (string) $ver->ocr_text : null,
                'ocrStatus' => (string) ($ver->ocr_status ?? 'none'),
                'ocrLanguage' => $ver->ocr_language !== null ? (string) $ver->ocr_language : null,
            ];
        })->values()->all();

        $hasFile = $version !== null
            && ! empty($version->file_path)
            && \Illuminate\Support\Facades\Storage::disk('local')->exists($version->file_path);

        return Inertia::render('reviews/show', [
            'document' => [
                'id' => $document->id,
                'documentNumber' => $document->document_number,
                'title' => $document->title,
                'description' => $document->description,
                'status' => $document->status,
                'version' => $version ? 'v'.$version->version_number : 'v1.0',
                'folderId' => $document->folder_id,
                'folderName' => $folder?->name ?? 'Root',
                'folderPath' => $folderPath,
                'breadcrumbs' => $breadcrumbs,
                'ownerName' => $document->creator?->name ?? 'Pengguna',
                'createdAtLabel' => Carbon::parse($document->created_at)
                    ->locale('id')
                    ->translatedFormat('j M Y'),
                'updatedAtLabel' => Carbon::parse($document->updated_at ?? $document->created_at)
                    ->locale('id')
                    ->translatedFormat('j M Y, H:i'),
                'inheritPermissions' => (bool) $document->inherit_permissions,
                'accessLabel' => $document->inherit_permissions
                    ? 'Diwarisi dari folder'
                    : 'Khusus dokumen',
                'tags' => $tags,
                'file' => $version !== null ? [
                    'versionId' => (int) $version->id,
                    'name' => (string) $version->file_name,
                    'size' => (int) $version->file_size,
                    'mimeType' => (string) $version->mime_type,
                    'pageCount' => $version->page_count !== null ? (int) $version->page_count : null,
                    'exists' => $hasFile,
                    'previewUrl' => $hasFile ? route('documents.preview', ['document' => $document, 'v' => $version->id]) : null,
                    'downloadUrl' => $hasFile ? route('documents.download', ['document' => $document, 'v' => $version->id]) : null,
                    'ocrText' => $version->ocr_text !== null ? (string) $version->ocr_text : null,
                    'ocrStatus' => (string) ($version->ocr_status ?? 'none'),
                    'ocrLanguage' => $version->ocr_language !== null ? (string) $version->ocr_language : null,
                ] : null,
                'versions' => $mappedVersions,
            ],
        ]);
    }

    public function decide(Request $request, Document $document): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! AccessControl::canReviewDocument($user, $document)) {
            abort(403, 'Anda tidak memiliki hak akses Reviewer untuk dokumen ini.');
        }

        $validated = $request->validate([
            'decision' => ['required', 'string', Rule::in(['draft', 'pending_review', 'approved', 'rejected'])],
            'notes' => ['required', 'string', 'max:2000'],
        ], [
            'decision.in' => 'Status dokumen tidak valid.',
            'notes.required' => 'Alasan perubahan wajib diisi.',
        ]);

        $decision = $validated['decision'];
        $notes = trim($validated['notes']);

        DB::transaction(function () use ($request, $user, $document, $decision, $notes): void {
            $document->update(['status' => $decision]);

            if (in_array($decision, ['approved', 'rejected'], true)) {
                $pendingQuery = DB::table('document_approvals')
                    ->where('document_id', $document->id)
                    ->where('decision', 'pending');

                if ($pendingQuery->exists()) {
                    $pendingQuery->update([
                        'reviewer_id' => $user->id,
                        'decision' => $decision,
                        'notes' => $notes,
                        'reviewed_at' => now(),
                    ]);
                } elseif ($document->current_version_id !== null) {
                    DB::table('document_approvals')->insert([
                        'document_id' => $document->id,
                        'version_id' => $document->current_version_id,
                        'submitted_by' => $document->created_by,
                        'reviewer_id' => $user->id,
                        'decision' => $decision,
                        'notes' => $notes,
                        'reviewed_at' => now(),
                        'created_at' => now(),
                    ]);
                }
            }

            $action = match ($decision) {
                'approved' => 'approve_document',
                'rejected' => 'reject_document',
                default => 'update_status',
            };

            DB::table('audit_logs')->insert([
                'user_id' => $user->id,
                'action' => $action,
                'entity_type' => 'document',
                'entity_id' => $document->id,
                'ip_address' => $request->ip(),
                'details' => json_encode([
                    'document_number' => $document->document_number,
                    'title' => $document->title,
                    'decision' => $decision,
                    'notes' => $notes,
                ], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            if ((int) $document->created_by !== (int) $user->id && in_array($decision, ['approved', 'rejected'], true)) {
                DB::table('notifications')->insert([
                    'user_id' => $document->created_by,
                    'type' => $decision === 'approved' ? 'document_approved' : 'document_rejected',
                    'title' => $decision === 'approved'
                        ? 'Dokumen Disetujui'
                        : 'Dokumen Ditolak',
                    'message' => $decision === 'approved'
                        ? "Dokumen \"{$document->title}\" telah disetujui oleh {$user->name}."
                        : "Dokumen \"{$document->title}\" ditolak oleh {$user->name}: {$notes}",
                    'document_id' => $document->id,
                    'is_read' => false,
                    'created_at' => now(),
                ]);
            }
        });

        return redirect()->route('reviews.index');
    }

    /**
     * @param  Collection<int, Folder>  $allFolders
     * @return list<int>
     */
    private function collectDescendantIds(int $folderId, Collection $allFolders): array
    {
        $ids = [$folderId];

        foreach ($allFolders as $folder) {
            if ($folder->parent_id === $folderId) {
                $ids = array_merge($ids, $this->collectDescendantIds($folder->id, $allFolders));
            }
        }

        return $ids;
    }

    /**
     * @param  Collection<int, Folder>  $allFolders
     * @return list<array{id: int, name: string}>
     */
    private function buildBreadcrumbs(Folder $folder, Collection $allFolders): array
    {
        $trail = [];
        $current = $folder;
        $visited = [];

        while ($current !== null && ! in_array($current->id, $visited, true)) {
            $visited[] = $current->id;
            array_unshift($trail, [
                'id' => $current->id,
                'name' => $current->name,
            ]);
            $current = $current->parent_id ? $allFolders->get($current->parent_id) : null;
        }

        return $trail;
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
