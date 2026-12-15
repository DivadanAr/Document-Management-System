<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\Folder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TrashController extends Controller
{
    public function index(): Response
    {
        $trashedDocuments = Document::onlyTrashed()
            ->with(['creator:id,name', 'folder:id,name'])
            ->orderByDesc('deleted_at')
            ->get();

        $versionIds = $trashedDocuments
            ->pluck('current_version_id')
            ->filter()
            ->unique()
            ->values()
            ->all();

        $versions = $versionIds === []
            ? collect()
            : DB::table('document_versions')
                ->whereIn('id', $versionIds)
                ->pluck('version_number', 'id');

        $documents = $trashedDocuments->map(function (Document $doc) use ($versions): array {
            $version = $doc->current_version_id
                ? $versions->get($doc->current_version_id)
                : null;

            return [
                'id' => $doc->id,
                'title' => $doc->title,
                'version' => $version ? 'v'.$version : 'v1.0',
                'deletedAt' => $doc->deleted_at
                    ? Carbon::parse($doc->deleted_at)->locale('id')->translatedFormat('j M Y')
                    : '-',
                'deletedBy' => $doc->creator?->name ?? 'Admin',
                'folderName' => $doc->folder?->name ?? 'Root',
            ];
        })->values()->all();

        $trashedFolders = Folder::onlyTrashed()
            ->with([
                'creator:id,name',
                'parent' => fn ($query) => $query->withTrashed()->select('id', 'name'),
            ])
            ->orderByDesc('deleted_at')
            ->get();

        $folders = $trashedFolders->map(function (Folder $folder): array {
            return [
                'id' => $folder->id,
                'name' => $folder->name,
                'deletedAt' => $folder->deleted_at
                    ? Carbon::parse($folder->deleted_at)->locale('id')->translatedFormat('j M Y')
                    : '-',
                'deletedBy' => $folder->creator?->name ?? 'Admin',
                'parentName' => $folder->parent?->name ?? 'Root',
            ];
        })->values()->all();

        return Inertia::render('admin/trash/index', [
            'documents' => $documents,
            'folders' => $folders,
        ]);
    }

    public function restoreDocument(Request $request, int $id): RedirectResponse
    {
        $document = Document::onlyTrashed()->findOrFail($id);

        if ($document->folder_id) {
            $folder = Folder::withTrashed()->find($document->folder_id);
            if ($folder && $folder->trashed()) {
                $folder->restore();
            }
        }

        $document->restore();

        $this->logAudit($request, 'document.restore', 'document', $document->id, [
            'title' => $document->title,
        ]);

        return back();
    }

    public function forceDeleteDocument(Request $request, int $id): RedirectResponse
    {
        $document = Document::onlyTrashed()->findOrFail($id);
        $title = $document->title;

        DB::transaction(function () use ($document): void {
            $document->forceFill(['current_version_id' => null])->saveQuietly();
            $document->forceDelete();
        });

        $this->logAudit($request, 'document.force_delete', 'document', $id, [
            'title' => $title,
        ]);

        return back();
    }

    public function restoreFolder(Request $request, int $id): RedirectResponse
    {
        $folder = Folder::onlyTrashed()->findOrFail($id);
        $folder->restore();

        $this->logAudit($request, 'folder.restore', 'folder', $folder->id, [
            'name' => $folder->name,
        ]);

        return back();
    }

    public function forceDeleteFolder(Request $request, int $id): RedirectResponse
    {
        $folder = Folder::onlyTrashed()->findOrFail($id);
        $name = $folder->name;

        $hasChildren = Folder::withTrashed()->where('parent_id', $folder->id)->exists();
        $hasDocuments = Document::withTrashed()->where('folder_id', $folder->id)->exists();

        if ($hasChildren || $hasDocuments) {
            return back()->withErrors([
                'trash' => 'Folder tidak dapat dihapus permanen karena masih memiliki subfolder atau dokumen di dalamnya.',
            ]);
        }

        $folder->forceDelete();

        $this->logAudit($request, 'folder.force_delete', 'folder', $id, [
            'name' => $name,
        ]);

        return back();
    }

    /**
     * @param  array<string, mixed>  $details
     */
    private function logAudit(
        Request $request,
        string $action,
        string $entityType,
        int $entityId,
        array $details = [],
    ): void {
        DB::table('audit_logs')->insert([
            'user_id' => $request->user()?->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'ip_address' => $request->ip(),
            'details' => json_encode($details, JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);
    }
}
