<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = $request->user()->id;

        $rows = DB::table('notifications')
            ->where('user_id', $userId)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $notifications = $rows->map(function (object $row): array {
            $type = strtolower((string) $row->type);

            return [
                'id' => (int) $row->id,
                'type' => $type,
                'category' => $this->resolveCategory($type),
                'title' => (string) $row->title,
                'message' => (string) $row->message,
                'documentId' => $row->document_id ? (int) $row->document_id : null,
                'isRead' => (bool) $row->is_read,
                'timeLabel' => $this->formatTime((string) $row->created_at),
            ];
        })->values()->all();

        return Inertia::render('notifications/index', [
            'notifications' => $notifications,
        ]);
    }

    public function markAsRead(Request $request, int $id): RedirectResponse
    {
        DB::table('notifications')
            ->where('id', $id)
            ->where('user_id', $request->user()->id)
            ->update(['is_read' => true]);

        return back();
    }

    public function markAllAsRead(Request $request): RedirectResponse
    {
        DB::table('notifications')
            ->where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        return back();
    }

    private function resolveCategory(string $type): string
    {
        if (str_contains($type, 'access') || str_contains($type, 'role') || str_contains($type, 'folder')) {
            return 'access';
        }

        if (
            str_contains($type, 'review') ||
            str_contains($type, 'approv') ||
            str_contains($type, 'reject') ||
            str_contains($type, 'revisi')
        ) {
            return 'review';
        }

        return 'other';
    }

    private function formatTime(string $timestamp): string
    {
        $date = Carbon::parse($timestamp)->locale('id');
        $now = now();

        if ($date->isToday()) {
            $diffHours = (int) $date->diffInHours($now);
            if ($diffHours >= 1) {
                return $diffHours.' jam lalu';
            }

            $diffMinutes = max(1, (int) $date->diffInMinutes($now));

            return $diffMinutes.' menit lalu';
        }

        if ($date->isYesterday()) {
            return 'Kemarin, '.$date->format('H:i');
        }

        return $date->translatedFormat('j M');
    }
}
