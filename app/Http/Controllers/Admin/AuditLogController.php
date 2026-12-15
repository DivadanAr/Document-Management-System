<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $actionFilter = $request->string('action')->toString() ?: 'all';
        $userFilter = $request->string('user_id')->toString() ?: 'all';
        $entityFilter = $request->string('entity_type')->toString() ?: 'all';
        $rangeFilter = $request->string('range')->toString() ?: '7d';

        $query = DB::table('audit_logs')
            ->leftJoin('users', 'audit_logs.user_id', '=', 'users.id')
            ->select(
                'audit_logs.id',
                'audit_logs.user_id',
                'users.name as user_name',
                'audit_logs.action',
                'audit_logs.entity_type',
                'audit_logs.entity_id',
                'audit_logs.ip_address',
                'audit_logs.details',
                'audit_logs.created_at',
            )
            ->orderByDesc('audit_logs.created_at')
            ->orderByDesc('audit_logs.id');

        if ($actionFilter !== 'all') {
            $query->where('audit_logs.action', $actionFilter);
        }

        if ($userFilter !== 'all' && is_numeric($userFilter)) {
            $query->where('audit_logs.user_id', (int) $userFilter);
        }

        if ($entityFilter !== 'all') {
            $query->where('audit_logs.entity_type', $entityFilter);
        }

        if ($rangeFilter === '7d') {
            $query->where('audit_logs.created_at', '>=', now()->subDays(7));
        } elseif ($rangeFilter === '30d') {
            $query->where('audit_logs.created_at', '>=', now()->subDays(30));
        }

        $totalCount = (clone $query)->count();

        $rows = $query->limit(50)->get();

        $logs = $rows->map(function (object $row): array {
            $details = [];
            if (is_string($row->details) && $row->details !== '') {
                $decoded = json_decode($row->details, true);
                if (is_array($decoded)) {
                    $details = $decoded;
                }
            } elseif (is_array($row->details)) {
                $details = $row->details;
            }

            return [
                'id' => (int) $row->id,
                'createdAt' => Carbon::parse((string) $row->created_at)
                    ->locale('id')
                    ->translatedFormat('j M, H:i'),
                'userName' => $row->user_name ?? 'Sistem',
                'action' => (string) $row->action,
                'entityLabel' => $this->formatEntityLabel(
                    $row->entity_type ? (string) $row->entity_type : null,
                    $row->entity_id ? (int) $row->entity_id : null,
                    $details,
                ),
                'ipAddress' => $row->ip_address ? (string) $row->ip_address : '-',
                'details' => $details,
            ];
        })->values()->all();

        $actionOptions = DB::table('audit_logs')
            ->select('action')
            ->distinct()
            ->orderBy('action')
            ->pluck('action')
            ->values()
            ->all();

        $entityOptions = DB::table('audit_logs')
            ->whereNotNull('entity_type')
            ->select('entity_type')
            ->distinct()
            ->orderBy('entity_type')
            ->pluck('entity_type')
            ->map(fn (string $type): array => [
                'value' => $type,
                'label' => $this->translateEntityType($type),
            ])
            ->values()
            ->all();

        $userOptions = User::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (User $user): array => [
                'value' => (string) $user->id,
                'label' => $user->name,
            ])
            ->values()
            ->all();

        return Inertia::render('admin/audit-logs/index', [
            'logs' => $logs,
            'totalCount' => $totalCount,
            'filters' => [
                'action' => $actionFilter,
                'user_id' => $userFilter,
                'entity_type' => $entityFilter,
                'range' => $rangeFilter,
            ],
            'actionOptions' => $actionOptions,
            'userOptions' => $userOptions,
            'entityOptions' => $entityOptions,
        ]);
    }

    /**
     * @param  array<string, mixed>  $details
     */
    private function formatEntityLabel(?string $entityType, ?int $entityId, array $details): string
    {
        if ($entityType === null) {
            return '-';
        }

        $prefix = $this->translateEntityType($entityType);

        $identifier = $details['document_number']
            ?? $details['title']
            ?? $details['name']
            ?? $details['email']
            ?? $details['username']
            ?? null;

        if ($identifier !== null && $identifier !== '') {
            $suffix = (string) $identifier;
            if (isset($details['version']) && $details['version'] !== '') {
                $suffix .= ' ('.$details['version'].')';
            }

            return $prefix.' · '.$suffix;
        }

        if ($entityId !== null) {
            return $prefix.' · #'.$entityId;
        }

        return $prefix;
    }

    private function translateEntityType(string $entityType): string
    {
        return match (strtolower($entityType)) {
            'document', 'documents' => 'Dokumen',
            'folder', 'folders' => 'Folder',
            'user', 'users' => 'Pengguna',
            'tag', 'tags' => 'Tag',
            default => ucfirst($entityType),
        };
    }
}
