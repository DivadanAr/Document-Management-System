<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\Folder;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DocumentController extends Controller
{
    public function index(Request $request): Response
    {
        $folderFilter = $request->string('folder')->toString() ?: 'all';
        $statusFilter = $request->string('status')->toString() ?: 'all';
        $tagFilter = $request->string('tag')->toString() ?: 'all';
        $ownerFilter = $request->string('owner')->toString() ?: 'all';
        $rangeFilter = $request->string('range')->toString() ?: 'all';

        $allFolders = Folder::query()
            ->orderBy('name')
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $directCounts = DB::table('documents')
            ->whereNull('deleted_at')
            ->select('folder_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('folder_id')
            ->pluck('aggregate', 'folder_id');

        $totalDocumentsCount = (int) $directCounts->sum();

        $selectedFolder = ($folderFilter !== 'all' && is_numeric($folderFilter))
            ? $allFolders->get((int) $folderFilter)
            : null;

        $folderIdsToInclude = null;
        if ($selectedFolder !== null) {
            $folderIdsToInclude = $this->collectDescendantIds($selectedFolder->id, $allFolders);
        }

        $query = Document::query()
            ->with(['creator:id,name', 'folder:id,name'])
            ->orderByDesc('updated_at')
            ->orderByDesc('id');

        if ($folderIdsToInclude !== null) {
            $query->whereIn('folder_id', $folderIdsToInclude);
        }

        if (in_array($statusFilter, ['draft', 'pending_review', 'approved', 'rejected'], true)) {
            $query->where('status', $statusFilter);
        }

        if ($ownerFilter !== 'all' && is_numeric($ownerFilter)) {
            $query->where('created_by', (int) $ownerFilter);
        }

        if ($tagFilter !== 'all' && is_numeric($tagFilter)) {
            $tagId = (int) $tagFilter;
            $query->whereExists(function ($sub) use ($tagId): void {
                $sub->select(DB::raw(1))
                    ->from('document_tags')
                    ->whereColumn('document_tags.document_id', 'documents.id')
                    ->where('document_tags.tag_id', $tagId);
            });
        }

        if ($rangeFilter === '7d') {
            $query->where('updated_at', '>=', now()->subDays(7));
        } elseif ($rangeFilter === '30d') {
            $query->where('updated_at', '>=', now()->subDays(30));
        }

        $docs = $query->get();
        $docIds = $docs->pluck('id')->all();

        $versionIds = $docs->pluck('current_version_id')->filter()->unique()->values()->all();
        $versions = $versionIds === []
            ? collect()
            : DB::table('document_versions')
                ->whereIn('id', $versionIds)
                ->get(['id', 'version_number', 'file_name', 'file_path', 'ocr_status'])
                ->keyBy('id');

        $docTags = $docIds === []
            ? collect()
            : DB::table('document_tags')
                ->join('tags', 'document_tags.tag_id', '=', 'tags.id')
                ->whereIn('document_tags.document_id', $docIds)
                ->select('document_tags.document_id', 'tags.id', 'tags.name', 'tags.color_hex')
                ->orderBy('tags.name')
                ->get()
                ->groupBy('document_id');

        $mappedDocuments = $docs->map(function (Document $doc) use ($versions, $docTags): array {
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
                'folderName' => $doc->folder?->name ?? 'Root',
                'ownerName' => $doc->creator?->name ?? 'Pengguna',
                'dateLabel' => Carbon::parse($doc->updated_at ?? $doc->created_at)
                    ->locale('id')
                    ->translatedFormat('j M Y'),
                'tags' => $tags,
            ];
        })->values()->all();

        $folderTree = $this->buildFolderTree($allFolders, $directCounts);

        $breadcrumbs = $selectedFolder
            ? $this->buildBreadcrumbs($selectedFolder, $allFolders)
            : [];

        $tagOptions = Tag::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Tag $tag): array => [
                'value' => (string) $tag->id,
                'label' => $tag->name,
            ])
            ->values()
            ->all();

        $ownerOptions = User::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (User $user): array => [
                'value' => (string) $user->id,
                'label' => $user->name,
            ])
            ->values()
            ->all();

        $flatFolders = $allFolders->values()->map(fn (Folder $f): array => [
            'value' => (string) $f->id,
            'label' => $this->resolveFolderPath($f, $allFolders),
        ])->values()->all();

        return Inertia::render('documents/index', [
            'documents' => $mappedDocuments,
            'totalDocumentsCount' => $totalDocumentsCount,
            'folderTree' => $folderTree,
            'breadcrumbs' => $breadcrumbs,
            'selectedFolderName' => $selectedFolder?->name ?? 'Semua dokumen',
            'filters' => [
                'folder' => $folderFilter,
                'status' => $statusFilter,
                'tag' => $tagFilter,
                'owner' => $ownerFilter,
                'range' => $rangeFilter,
            ],
            'tagOptions' => $tagOptions,
            'ownerOptions' => $ownerOptions,
            'folderOptions' => $flatFolders,
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $folderId = $request->integer('folder');
        $folder = $folderId > 0 ? Folder::query()->find($folderId) : null;

        if ($folder === null) {
            return redirect()->route('documents.index');
        }

        $allFolders = Folder::query()
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $breadcrumbs = $this->buildBreadcrumbs($folder, $allFolders);
        $path = collect($breadcrumbs)->pluck('name')->implode(' / ');

        $tags = Tag::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'color_hex'])
            ->map(fn (Tag $tag): array => [
                'id' => $tag->id,
                'name' => $tag->name,
                'colorHex' => strtoupper($tag->color_hex),
            ])
            ->values()
            ->all();

        $nextNumber = (int) (Document::withTrashed()->max('id') ?? 0) + 1;
        $previewDocumentNumber = sprintf('DOC-%s-%04d', now()->format('Y'), $nextNumber);

        return Inertia::render('documents/create', [
            'folder' => [
                'id' => $folder->id,
                'name' => $folder->name,
                'path' => $path,
                'breadcrumbs' => $breadcrumbs,
            ],
            'tags' => $tags,
            'previewMeta' => [
                'documentNumber' => $previewDocumentNumber,
                'ownerName' => $request->user()->name,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'folder_id' => ['required', 'integer', 'exists:folders,id'],
            'description' => ['nullable', 'string', 'max:2000'],
            'tag_ids' => ['nullable', 'array'],
            'tag_ids.*' => ['integer', 'exists:tags,id'],
            'inherit_permissions' => ['sometimes', 'boolean'],
            'submit_action' => ['nullable', 'string', Rule::in(['draft', 'submit_review'])],
            'file' => ['nullable', 'file', 'max:51200', 'extensions:pdf,png,jpg,jpeg,webp,doc,docx,xls,xlsx,ppt,pptx'],
            'ocr_text' => ['nullable', 'string', 'max:500000'],
            'ocr_language' => ['nullable', 'string', 'max:20'],
            'page_count' => ['nullable', 'integer', 'min:1', 'max:10000'],
        ], [
            'title.required' => 'Judul dokumen wajib diisi.',
            'folder_id.required' => 'Folder tujuan wajib ditentukan.',
            'folder_id.exists' => 'Folder tidak ditemukan.',
            'file.max' => 'Ukuran file maksimal 50 MB.',
            'file.extensions' => 'Format file harus PDF, gambar (PNG/JPG/WEBP), atau dokumen Office.',
        ]);

        $status = ($validated['submit_action'] ?? 'draft') === 'submit_review'
            ? 'pending_review'
            : 'draft';

        $ocrText = isset($validated['ocr_text']) ? trim($validated['ocr_text']) : '';
        $hasOcr = $ocrText !== '';

        /** @var Document $createdDocument */
        $createdDocument = DB::transaction(function () use ($request, $validated, $status, $ocrText, $hasOcr): Document {
            $nextNumber = (int) (Document::withTrashed()->max('id') ?? 0) + 1;
            $documentNumber = sprintf('DOC-%s-%04d', now()->format('Y'), $nextNumber);

            $document = Document::query()->create([
                'folder_id' => (int) $validated['folder_id'],
                'document_number' => $documentNumber,
                'title' => trim($validated['title']),
                'description' => $validated['description'] ?? null,
                'status' => $status,
                'inherit_permissions' => (bool) ($validated['inherit_permissions'] ?? true),
                'created_by' => $request->user()->id,
            ]);

            if (! empty($validated['tag_ids'])) {
                $rows = collect($validated['tag_ids'])
                    ->unique()
                    ->map(fn ($tagId): array => [
                        'document_id' => $document->id,
                        'tag_id' => (int) $tagId,
                    ])
                    ->all();

                DB::table('document_tags')->insert($rows);
            }

            if ($request->hasFile('file')) {
                $uploaded = $request->file('file');
                $path = $uploaded->store('documents', 'local');

                $versionId = DB::table('document_versions')->insertGetId([
                    'document_id' => $document->id,
                    'version_number' => '1.0',
                    'file_name' => $uploaded->getClientOriginalName(),
                    'file_path' => $path,
                    'mime_type' => $uploaded->getClientMimeType() ?: 'application/octet-stream',
                    'file_size' => $uploaded->getSize(),
                    'page_count' => isset($validated['page_count']) ? (int) $validated['page_count'] : null,
                    'change_notes' => 'Dokumen awal diunggah',
                    'ocr_text' => $hasOcr ? $ocrText : null,
                    'ocr_status' => $hasOcr ? 'completed' : 'none',
                    'ocr_language' => $hasOcr ? ($validated['ocr_language'] ?? 'ind+eng') : null,
                    'uploaded_by' => $request->user()->id,
                    'created_at' => now(),
                ]);

                $document->update(['current_version_id' => $versionId]);
            }

            DB::table('audit_logs')->insert([
                'user_id' => $request->user()->id,
                'action' => $status === 'pending_review' ? 'upload_and_submit' : 'upload',
                'entity_type' => 'document',
                'entity_id' => $document->id,
                'ip_address' => $request->ip(),
                'details' => json_encode([
                    'document_number' => $document->document_number,
                    'title' => $document->title,
                    'version' => 'v1.0',
                    'status' => $status,
                    'has_ocr' => $hasOcr,
                ], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return $document;
        });

        return redirect()->route('documents.show', $createdDocument);
    }

    public function show(Document $document): Response
    {
        $document->load(['creator:id,name', 'folder:id,parent_id,name']);

        $allFolders = Folder::query()
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $folder = $document->folder;
        $breadcrumbs = $folder ? $this->buildBreadcrumbs($folder, $allFolders) : [];
        $folderPath = $folder ? $this->resolveFolderPath($folder, $allFolders) : 'Root';

        $version = $document->current_version_id
            ? DB::table('document_versions')->where('id', $document->current_version_id)->first()
            : null;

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

        $hasFile = $version !== null
            && ! empty($version->file_path)
            && Storage::disk('local')->exists($version->file_path);

        return Inertia::render('documents/show', [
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
                    'name' => (string) $version->file_name,
                    'size' => (int) $version->file_size,
                    'mimeType' => (string) $version->mime_type,
                    'pageCount' => $version->page_count !== null ? (int) $version->page_count : null,
                    'exists' => $hasFile,
                    'previewUrl' => $hasFile ? route('documents.preview', $document) : null,
                    'downloadUrl' => $hasFile ? route('documents.download', $document) : null,
                    'ocrText' => $version->ocr_text !== null ? (string) $version->ocr_text : null,
                    'ocrStatus' => (string) ($version->ocr_status ?? 'none'),
                    'ocrLanguage' => $version->ocr_language !== null ? (string) $version->ocr_language : null,
                ] : null,
            ],
        ]);
    }

    public function preview(Document $document): BinaryFileResponse
    {
        if (! $document->current_version_id) {
            abort(404);
        }

        $version = DB::table('document_versions')->where('id', $document->current_version_id)->first();
        if (! $version || ! Storage::disk('local')->exists($version->file_path)) {
            abort(404);
        }

        $safeFileName = str_replace(['"', '\\', "\r", "\n"], '', (string) $version->file_name);

        return response()->file(
            Storage::disk('local')->path($version->file_path),
            [
                'Content-Type' => $version->mime_type ?: 'application/octet-stream',
                'Content-Disposition' => 'inline; filename="'.$safeFileName.'"',
                'X-Content-Type-Options' => 'nosniff',
            ],
        );
    }

    public function updateOcr(Request $request, Document $document): RedirectResponse
    {
        if (! $document->current_version_id) {
            return back();
        }

        $validated = $request->validate([
            'ocr_text' => ['nullable', 'string', 'max:500000'],
            'ocr_language' => ['nullable', 'string', 'max:20'],
            'page_count' => ['nullable', 'integer', 'min:1', 'max:10000'],
        ]);

        $ocrText = isset($validated['ocr_text']) ? trim($validated['ocr_text']) : '';
        $hasOcr = $ocrText !== '';

        $updatePayload = [
            'ocr_text' => $hasOcr ? $ocrText : null,
            'ocr_status' => $hasOcr ? 'completed' : 'none',
            'ocr_language' => $hasOcr ? ($validated['ocr_language'] ?? 'ind+eng') : null,
        ];

        if (isset($validated['page_count'])) {
            $updatePayload['page_count'] = (int) $validated['page_count'];
        }

        DB::table('document_versions')
            ->where('id', $document->current_version_id)
            ->update($updatePayload);

        $document->touch();

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => 'ocr_extract',
            'entity_type' => 'document',
            'entity_id' => $document->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'document_number' => $document->document_number,
                'title' => $document->title,
                'ocr_status' => $updatePayload['ocr_status'],
                'ocr_language' => $updatePayload['ocr_language'],
            ], JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);

        return back();
    }

    public function submitReview(Request $request, Document $document): RedirectResponse
    {
        $document->update(['status' => 'pending_review']);

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => 'submit_review',
            'entity_type' => 'document',
            'entity_id' => $document->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'document_number' => $document->document_number,
                'title' => $document->title,
            ], JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);

        return back();
    }

    public function download(Request $request, Document $document): BinaryFileResponse|RedirectResponse
    {
        if (! $document->current_version_id) {
            return back();
        }

        $version = DB::table('document_versions')->where('id', $document->current_version_id)->first();
        if (! $version || ! Storage::disk('local')->exists($version->file_path)) {
            return back();
        }

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => 'download',
            'entity_type' => 'document',
            'entity_id' => $document->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'document_number' => $document->document_number,
                'version' => 'v'.$version->version_number,
            ], JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);

        return response()->download(
            Storage::disk('local')->path($version->file_path),
            $version->file_name,
        );
    }

    public function destroy(Request $request, Document $document): RedirectResponse
    {
        $document->delete();

        DB::table('audit_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => 'delete',
            'entity_type' => 'document',
            'entity_id' => $document->id,
            'ip_address' => $request->ip(),
            'details' => json_encode([
                'document_number' => $document->document_number,
                'title' => $document->title,
            ], JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);

        return back();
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
     * @param  Collection<int, int>  $directCounts
     * @return list<array<string, mixed>>
     */
    private function buildFolderTree(Collection $allFolders, Collection $directCounts, ?int $parentId = null): array
    {
        return $allFolders
            ->filter(fn (Folder $folder): bool => $folder->parent_id === $parentId)
            ->values()
            ->map(function (Folder $folder) use ($allFolders, $directCounts): array {
                $children = $this->buildFolderTree($allFolders, $directCounts, $folder->id);
                $direct = (int) ($directCounts->get($folder->id) ?? 0);
                $childSum = collect($children)->sum('documentCount');

                return [
                    'id' => $folder->id,
                    'name' => $folder->name,
                    'documentCount' => $direct + $childSum,
                    'children' => $children,
                ];
            })
            ->all();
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
        return collect($this->buildBreadcrumbs($folder, $allFolders))
            ->pluck('name')
            ->implode(' / ');
    }
}
