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

class FolderController extends Controller
{
    public function index(Request $request, ?Folder $folder = null): Response
    {
        /** @var User $user */
        $user = $request->user();

        $allFolders = Folder::query()
            ->with(['creator:id,name'])
            ->orderBy('name')
            ->get()
            ->keyBy('id');

        $accessibleFolderIds = AccessControl::accessibleFolderIds($user, $allFolders);
        $reviewerFolderIds = AccessControl::reviewerFolderIds($user, $allFolders);
        $navigableFolderIds = AccessControl::navigableFolderIds($user, $allFolders, $accessibleFolderIds);

        if ($folder !== null && ! isset($navigableFolderIds[$folder->id])) {
            abort(403, 'Anda tidak memiliki akses ke folder ini.');
        }

        $docCountQuery = DB::table('documents')->whereNull('deleted_at');
        AccessControl::applyDocumentAccessFilter($docCountQuery, $user, $reviewerFolderIds, 'documents');
        $documentCounts = $docCountQuery
            ->select('folder_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('folder_id')
            ->pluck('aggregate', 'folder_id');

        $subfolderCounts = $allFolders
            ->filter(fn (Folder $item): bool => $item->parent_id !== null && isset($navigableFolderIds[$item->id]))
            ->groupBy('parent_id')
            ->map(fn (Collection $group): int => $group->count());

        $visibleFolders = $allFolders
            ->filter(function (Folder $item) use ($folder, $navigableFolderIds): bool {
                if (! isset($navigableFolderIds[$item->id])) {
                    return false;
                }

                return $folder ? $item->parent_id === $folder->id : $item->parent_id === null;
            })
            ->values();

        $mappedFolders = $visibleFolders
            ->map(fn (Folder $item): array => $this->mapFolder(
                $item,
                $allFolders,
                $documentCounts,
                $subfolderCounts,
            ))
            ->all();

        $currentFolder = null;
        $breadcrumbs = [];
        $mappedDocuments = [];

        if ($folder !== null) {
            $loadedFolder = $allFolders->get($folder->id) ?? $folder->load('creator:id,name');
            $currentFolder = $this->mapFolder(
                $loadedFolder,
                $allFolders,
                $documentCounts,
                $subfolderCounts,
            );
            $breadcrumbs = $this->buildBreadcrumbs($loadedFolder, $allFolders);
            $mappedDocuments = $this->loadFolderDocuments($loadedFolder, $user, $reviewerFolderIds);
        }

        return Inertia::render('folders/index', [
            'currentFolder' => $currentFolder,
            'breadcrumbs' => $breadcrumbs,
            'folders' => $mappedFolders,
            'documents' => $mappedDocuments,
            'canUpload' => $currentFolder !== null && isset($accessibleFolderIds[$currentFolder['id']]),
            'canCreateSubfolder' => $currentFolder !== null
                && ($user->isAdmin() || $user->isManajer())
                && isset($accessibleFolderIds[$currentFolder['id']]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdmin() && ! $user->isManajer()) {
            abort(403, 'Anda tidak memiliki izin untuk membuat folder.');
        }

        $parentId = $request->input('parent_id');

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('folders', 'name')->where(function ($query) use ($parentId) {
                    if ($parentId === null || $parentId === '') {
                        return $query->whereNull('parent_id');
                    }

                    return $query->where('parent_id', $parentId);
                }),
            ],
            'parent_id' => ['required', 'integer', 'exists:folders,id'],
        ], [
            'name.required' => 'Nama subfolder wajib diisi.',
            'name.max' => 'Nama subfolder maksimal 150 karakter.',
            'name.unique' => 'Nama subfolder sudah ada di lokasi ini.',
            'parent_id.required' => 'Manajer hanya dapat membuat subfolder di dalam folder yang sudah ada.',
            'parent_id.exists' => 'Folder induk tidak ditemukan.',
        ]);

        if (! AccessControl::canAccessFolder($user, (int) $validated['parent_id'])) {
            abort(403, 'Anda tidak memiliki akses ke folder induk ini.');
        }

        Folder::query()->create([
            'name' => trim($validated['name']),
            'parent_id' => (int) $validated['parent_id'],
            'created_by' => $user->id,
        ]);

        return back();
    }

    /**
     * @param  Collection<int, Folder>  $allFolders
     * @param  Collection<int, int>  $documentCounts
     * @param  Collection<int, int>  $subfolderCounts
     * @return array<string, mixed>
     */
    private function mapFolder(
        Folder $folder,
        Collection $allFolders,
        Collection $documentCounts,
        Collection $subfolderCounts,
    ): array {
        $parent = $folder->parent_id ? $allFolders->get($folder->parent_id) : null;
        $breadcrumbs = $this->buildBreadcrumbs($folder, $allFolders);
        $path = collect($breadcrumbs)->pluck('name')->implode(' / ');

        return [
            'id' => $folder->id,
            'parentId' => $folder->parent_id,
            'parentName' => $parent?->name,
            'name' => $folder->name,
            'path' => $path,
            'creatorName' => $folder->creator?->name ?? 'Admin',
            'createdAt' => $folder->created_at
                ? Carbon::parse($folder->created_at)->locale('id')->translatedFormat('j M Y')
                : '-',
            'documentCount' => (int) ($documentCounts->get($folder->id) ?? 0),
            'subfolderCount' => (int) ($subfolderCounts->get($folder->id) ?? 0),
            'accesses' => [],
        ];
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
     * @param  array<int, true>  $reviewerFolderIds
     * @return list<array<string, mixed>>
     */
    private function loadFolderDocuments(Folder $folder, User $user, array $reviewerFolderIds): array
    {
        $query = Document::query()
            ->with(['creator:id,name'])
            ->where('folder_id', $folder->id)
            ->orderByDesc('updated_at')
            ->orderByDesc('id');

        AccessControl::applyDocumentAccessFilter($query, $user, $reviewerFolderIds);

        $docs = $query->get();

        if ($docs->isEmpty()) {
            return [];
        }

        $docIds = $docs->pluck('id')->all();
        $versionIds = $docs->pluck('current_version_id')->filter()->unique()->values()->all();

        $versions = $versionIds === []
            ? collect()
            : DB::table('document_versions')
                ->whereIn('id', $versionIds)
                ->get(['id', 'version_number', 'file_name', 'file_path', 'ocr_status'])
                ->keyBy('id');

        $docTags = DB::table('document_tags')
            ->join('tags', 'document_tags.tag_id', '=', 'tags.id')
            ->whereIn('document_tags.document_id', $docIds)
            ->select('document_tags.document_id', 'tags.id', 'tags.name', 'tags.color_hex')
            ->orderBy('tags.name')
            ->get()
            ->groupBy('document_id');

        return $docs->map(function (Document $doc) use ($folder, $versions, $docTags): array {
            $version = $doc->current_version_id
                ? $versions->get($doc->current_version_id)
                : null;

            $tags = ($docTags->get($doc->id) ?? collect())->map(fn (object $tag): array => [
                'id' => (int) $tag->id,
                'name' => (string) $tag->name,
                'colorHex' => strtoupper((string) $tag->color_hex),
            ])->values()->all();

            return [
                'id' => $doc->id,
                'documentNumber' => $doc->document_number,
                'title' => $doc->title,
                'description' => $doc->description,
                'status' => $doc->status,
                'version' => $version ? 'v'.$version->version_number : 'v1.0',
                'hasFile' => $version !== null && ! empty($version->file_path),
                'hasOcr' => $version !== null && ($version->ocr_status ?? 'none') === 'completed',
                'folderId' => $doc->folder_id,
                'folderName' => $folder->name,
                'ownerName' => $doc->creator?->name ?? 'Pengguna',
                'dateLabel' => Carbon::parse($doc->updated_at ?? $doc->created_at)
                    ->locale('id')
                    ->translatedFormat('j M Y'),
                'tags' => $tags,
            ];
        })->values()->all();
    }
}
