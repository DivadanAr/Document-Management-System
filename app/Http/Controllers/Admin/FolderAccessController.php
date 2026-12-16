<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AccessRole;
use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\Folder;
use App\Models\FolderAccess;
use App\Models\User;
use App\Services\RoleAssignmentValidator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FolderAccessController extends Controller
{
    public function index(?Folder $folder = null): Response
    {
        $allFolders = Folder::query()
            ->with(['creator:id,name'])
            ->orderBy('name')
            ->get()
            ->keyBy('id');

        $documentCounts = DB::table('documents')
            ->whereNull('deleted_at')
            ->select('folder_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('folder_id')
            ->pluck('aggregate', 'folder_id');

        $subfolderCounts = DB::table('folders')
            ->whereNull('deleted_at')
            ->whereNotNull('parent_id')
            ->select('parent_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('parent_id')
            ->pluck('aggregate', 'parent_id');

        $accessRows = FolderAccess::query()
            ->with('user:id,name,email')
            ->orderBy('created_at')
            ->get()
            ->groupBy('folder_id');

        $visibleFolders = $allFolders
            ->filter(fn (Folder $item): bool => $folder ? $item->parent_id === $folder->id : $item->parent_id === null)
            ->values();

        $mappedFolders = $visibleFolders
            ->map(fn (Folder $item): array => $this->mapFolder(
                $item,
                $allFolders,
                $documentCounts,
                $subfolderCounts,
                $accessRows->get($item->id) ?? collect(),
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
                $accessRows->get($loadedFolder->id) ?? collect(),
            );
            $breadcrumbs = $this->buildBreadcrumbs($loadedFolder, $allFolders);
            $mappedDocuments = $this->loadFolderDocuments($loadedFolder);
        }

        $assignableUsers = User::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
            ])
            ->values()
            ->all();

        return Inertia::render('admin/folder-access/index', [
            'currentFolder' => $currentFolder,
            'breadcrumbs' => $breadcrumbs,
            'folders' => $mappedFolders,
            'documents' => $mappedDocuments,
            'assignableUsers' => $assignableUsers,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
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
            'parent_id' => ['nullable', 'integer', 'exists:folders,id'],
        ], [
            'name.required' => 'Nama folder wajib diisi.',
            'name.max' => 'Nama folder maksimal 150 karakter.',
            'name.unique' => 'Nama folder sudah ada di lokasi ini.',
            'parent_id.exists' => 'Folder induk tidak ditemukan.',
        ]);

        Folder::query()->create([
            'name' => trim($validated['name']),
            'parent_id' => $validated['parent_id'] ?? null,
            'created_by' => $request->user()->id,
        ]);

        return back();
    }

    public function update(Request $request, Folder $folder): RedirectResponse
    {
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('folders', 'name')
                    ->where(function ($query) use ($folder) {
                        if ($folder->parent_id === null) {
                            return $query->whereNull('parent_id');
                        }

                        return $query->where('parent_id', $folder->parent_id);
                    })
                    ->ignore($folder->id),
            ],
        ], [
            'name.required' => 'Nama folder wajib diisi.',
            'name.max' => 'Nama folder maksimal 150 karakter.',
            'name.unique' => 'Nama folder sudah ada di lokasi ini.',
        ]);

        $folder->update([
            'name' => trim($validated['name']),
        ]);

        return back();
    }

    public function destroy(Folder $folder): RedirectResponse
    {
        $parentId = $folder->parent_id;

        DB::transaction(function () use ($folder): void {
            $this->softDeleteRecursive($folder);
        });

        if ($parentId !== null) {
            return redirect()->route('admin.folder-access.index', ['folder' => $parentId]);
        }

        return redirect()->route('admin.folder-access.index');
    }

    public function storeAccess(Request $request, Folder $folder, RoleAssignmentValidator $validator): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role' => ['required', 'string', Rule::in(['reviewer', 'contributor'])],
        ], [
            'user_id.required' => 'Pilih pengguna terlebih dahulu.',
            'user_id.exists' => 'Pengguna tidak ditemukan.',
            'role.in' => 'Peran akses tidak valid.',
        ]);

        /** @var User $targetUser */
        $targetUser = User::query()->findOrFail($validated['user_id']);
        $validator->validateAssignment($targetUser, AccessRole::from($validated['role']));

        FolderAccess::query()->updateOrCreate(
            [
                'folder_id' => $folder->id,
                'user_id' => $validated['user_id'],
            ],
            [
                'role' => $validated['role'],
                'assigned_by' => $request->user()->id,
                'created_at' => now(),
            ],
        );

        if ((int) $targetUser->id !== (int) $request->user()->id) {
            $roleLabel = $validated['role'] === 'reviewer' ? 'Reviewer' : 'Contributor';

            DB::table('notifications')->insert([
                'user_id' => $targetUser->id,
                'type' => 'folder_access_assigned',
                'title' => 'Akses Folder Diberikan',
                'message' => "{$request->user()->name} memberikan Anda akses sebagai {$roleLabel} pada folder \"{$folder->name}\".",
                'document_id' => null,
                'is_read' => false,
                'created_at' => now(),
            ]);
        }

        return back();
    }

    public function destroyAccess(Request $request, Folder $folder, FolderAccess $access): RedirectResponse
    {
        if ($access->folder_id !== $folder->id) {
            abort(404);
        }

        $targetUserId = (int) $access->user_id;
        $access->delete();

        if ($targetUserId !== (int) $request->user()->id) {
            DB::table('notifications')->insert([
                'user_id' => $targetUserId,
                'type' => 'folder_access_revoked',
                'title' => 'Akses Folder Dicabut',
                'message' => "{$request->user()->name} mencabut akses Anda pada folder \"{$folder->name}\".",
                'document_id' => null,
                'is_read' => false,
                'created_at' => now(),
            ]);
        }

        return back();
    }

    private function softDeleteRecursive(Folder $folder): void
    {
        $children = Folder::query()->where('parent_id', $folder->id)->get();

        foreach ($children as $child) {
            $this->softDeleteRecursive($child);
        }

        $folder->delete();
    }

    /**
     * @param  Collection<int, Folder>  $allFolders
     * @param  Collection<int, int>  $documentCounts
     * @param  Collection<int, int>  $subfolderCounts
     * @param  Collection<int, FolderAccess>  $accesses
     * @return array<string, mixed>
     */
    private function mapFolder(
        Folder $folder,
        Collection $allFolders,
        Collection $documentCounts,
        Collection $subfolderCounts,
        Collection $accesses,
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
            'accesses' => $accesses->map(fn (FolderAccess $access): array => [
                'id' => $access->id,
                'userId' => $access->user_id,
                'userName' => $access->user?->name ?? 'Pengguna',
                'userEmail' => $access->user?->email ?? '',
                'role' => $access->role,
            ])->values()->all(),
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
     * @return list<array<string, mixed>>
     */
    private function loadFolderDocuments(Folder $folder): array
    {
        $docs = Document::query()
            ->with(['creator:id,name'])
            ->where('folder_id', $folder->id)
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get();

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
