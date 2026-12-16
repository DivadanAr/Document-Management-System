<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\Folder;
use App\Models\User;
use App\Support\AccessControl;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class GlobalSearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $queryText = trim($request->string('q')->toString());

        if ($queryText === '') {
            return response()->json([
                'query' => '',
                'folders' => [],
                'documents' => [],
            ]);
        }

        $allFolders = Folder::query()
            ->orderBy('name')
            ->get(['id', 'parent_id', 'name'])
            ->keyBy('id');

        $accessibleFolderIds = AccessControl::accessibleFolderIds($user, $allFolders);
        $navigableFolderIds = AccessControl::navigableFolderIds($user, $allFolders, $accessibleFolderIds);
        $reviewerFolderIds = AccessControl::reviewerFolderIds($user, $allFolders);

        $isAdmin = $user->isAdmin();

        $matchedFolders = $allFolders
            ->filter(function (Folder $folder) use ($navigableFolderIds, $queryText): bool {
                if (! isset($navigableFolderIds[(int) $folder->id])) {
                    return false;
                }

                return mb_stripos($folder->name, $queryText) !== false;
            })
            ->sortBy(function (Folder $folder) use ($queryText): array {
                $startsWith = mb_stripos($folder->name, $queryText) === 0 ? 0 : 1;
                $depthFlag = $folder->parent_id === null ? 0 : 1;

                return [$startsWith, $depthFlag, mb_strtolower($folder->name)];
            })
            ->take(8)
            ->map(function (Folder $folder) use ($allFolders, $isAdmin): array {
                $isSubfolder = $folder->parent_id !== null;
                $path = $this->resolveFolderPath((int) $folder->id, $allFolders);

                return [
                    'id' => (int) $folder->id,
                    'name' => $folder->name,
                    'isSubfolder' => $isSubfolder,
                    'path' => $path,
                    'href' => $isAdmin
                        ? route('admin.folder-access.index', ['folder' => $folder->id], false)
                        : route('folders.index', ['folder' => $folder->id], false),
                ];
            })
            ->values()
            ->all();

        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $queryText);
        $like = '%'.$escaped.'%';

        $docQuery = Document::query()
            ->leftJoin('document_versions as cv', 'documents.current_version_id', '=', 'cv.id')
            ->select([
                'documents.id',
                'documents.folder_id',
                'documents.document_number',
                'documents.title',
                'documents.description',
                'documents.status',
                'cv.version_number',
                'cv.file_name',
                'cv.ocr_text',
            ])
            ->orderByDesc('documents.updated_at')
            ->orderByDesc('documents.id');

        AccessControl::applyDocumentAccessFilter($docQuery, $user, $reviewerFolderIds, 'documents');

        $docQuery->where(function ($q) use ($like): void {
            $q->where('documents.title', 'like', $like)
                ->orWhere('documents.document_number', 'like', $like)
                ->orWhere('documents.description', 'like', $like)
                ->orWhere('cv.file_name', 'like', $like)
                ->orWhere('cv.ocr_text', 'like', $like);
        });

        $matchedDocuments = $docQuery
            ->limit(10)
            ->get()
            ->map(function (Document $doc) use ($allFolders, $queryText): array {
                $ocrText = $doc->getAttribute('ocr_text');
                $fileName = $doc->getAttribute('file_name');
                $versionNumber = $doc->getAttribute('version_number');

                $ocrSnippet = is_string($ocrText) && $ocrText !== ''
                    ? $this->extractSnippet($ocrText, $queryText)
                    : null;

                $matchType = $this->detectMatchType(
                    $doc->title,
                    $doc->document_number,
                    $doc->description,
                    is_string($fileName) ? $fileName : null,
                    $ocrSnippet !== null,
                    $queryText,
                );

                return [
                    'id' => (int) $doc->id,
                    'documentNumber' => $doc->document_number,
                    'title' => $doc->title,
                    'status' => $doc->status,
                    'version' => is_string($versionNumber) && $versionNumber !== '' ? 'v'.$versionNumber : 'v1.0',
                    'folderPath' => $this->resolveFolderPath((int) $doc->folder_id, $allFolders),
                    'matchType' => $matchType,
                    'ocrSnippet' => $ocrSnippet,
                    'href' => route('documents.show', ['document' => $doc->id], false),
                ];
            })
            ->values()
            ->all();

        return response()->json([
            'query' => $queryText,
            'folders' => $matchedFolders,
            'documents' => $matchedDocuments,
        ]);
    }

    /**
     * @param  Collection<int, Folder>  $allFolders
     */
    private function resolveFolderPath(int $folderId, Collection $allFolders): string
    {
        $segments = [];
        $current = $allFolders->get($folderId);
        $visited = [];

        while ($current !== null && ! isset($visited[$current->id])) {
            $visited[$current->id] = true;
            array_unshift($segments, $current->name);
            $current = $current->parent_id ? $allFolders->get((int) $current->parent_id) : null;
        }

        return $segments !== [] ? implode(' / ', $segments) : 'Root';
    }

    private function extractSnippet(string $text, string $query): ?string
    {
        $normalized = preg_replace('/\s+/u', ' ', trim($text));
        if (! is_string($normalized) || $normalized === '') {
            return null;
        }

        $pos = mb_stripos($normalized, $query);
        if ($pos === false) {
            return null;
        }

        $contextRadius = 55;
        $start = max(0, $pos - $contextRadius);
        $length = mb_strlen($query) + ($contextRadius * 2);
        $excerpt = mb_substr($normalized, $start, $length);

        if ($start > 0) {
            $excerpt = '...'.$excerpt;
        }

        if ($start + $length < mb_strlen($normalized)) {
            $excerpt .= '...';
        }

        return $excerpt;
    }

    private function detectMatchType(
        string $title,
        string $documentNumber,
        ?string $description,
        ?string $fileName,
        bool $hasOcrMatch,
        string $query,
    ): string {
        if (mb_stripos($title, $query) !== false) {
            return 'title';
        }

        if (mb_stripos($documentNumber, $query) !== false) {
            return 'number';
        }

        if ($hasOcrMatch) {
            return 'ocr';
        }

        if (is_string($fileName) && mb_stripos($fileName, $query) !== false) {
            return 'file';
        }

        if (is_string($description) && mb_stripos($description, $query) !== false) {
            return 'description';
        }

        return 'title';
    }
}
