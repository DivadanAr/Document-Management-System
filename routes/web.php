<?php

use App\Http\Controllers\Admin\AuditLogController as AdminAuditLogController;
use App\Http\Controllers\Admin\FolderAccessController as AdminFolderAccessController;
use App\Http\Controllers\Admin\TagController as AdminTagController;
use App\Http\Controllers\Admin\TrashController as AdminTrashController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentAiController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\FolderController;
use App\Http\Controllers\GlobalSearchController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ReviewController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'active'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('cari', GlobalSearchController::class)->name('global-search');

    Route::get('dokumen', [DocumentController::class, 'index'])->name('documents.index');
    Route::get('folder/{folder?}', [FolderController::class, 'index'])->name('folders.index');
    Route::get('dokumen/upload', [DocumentController::class, 'create'])->name('documents.create');
    Route::post('dokumen', [DocumentController::class, 'store'])->name('documents.store');
    Route::get('dokumen/{document}', [DocumentController::class, 'show'])->name('documents.show');
    Route::get('dokumen/{document}/revisi', [DocumentController::class, 'createRevision'])->name('documents.revision.create');
    Route::post('dokumen/{document}/revisi', [DocumentController::class, 'storeRevision'])->name('documents.revision.store');
    Route::get('dokumen/{document}/pratinjau', [DocumentController::class, 'preview'])->name('documents.preview');
    Route::patch('dokumen/{document}/ocr', [DocumentController::class, 'updateOcr'])->name('documents.ocr.update');
    Route::get('dokumen/{document}/tanya-ai', [DocumentAiController::class, 'index'])
        ->name('documents.ai-messages.index');
    Route::post('dokumen/{document}/tanya-ai', [DocumentAiController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('documents.ask-ai');
    Route::delete('dokumen/{document}/tanya-ai', [DocumentAiController::class, 'destroy'])
        ->name('documents.ai-messages.destroy');
    Route::post('dokumen/{document}/ajukan-review', [DocumentController::class, 'submitReview'])->name('documents.submit-review');
    Route::get('dokumen/{document}/unduh', [DocumentController::class, 'download'])->name('documents.download');
    Route::delete('dokumen/{document}', [DocumentController::class, 'destroy'])->name('documents.destroy');

    Route::get('notifikasi', [NotificationController::class, 'index'])->name('notifications.index');
    Route::patch('notifikasi/{id}/baca', [NotificationController::class, 'markAsRead'])->name('notifications.read');
    Route::post('notifikasi/baca-semua', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');

    Route::middleware(['role:manajer'])->group(function () {
        Route::post('folder', [FolderController::class, 'store'])->name('folders.store');
        Route::get('antrian-review', [ReviewController::class, 'index'])->name('reviews.index');
        Route::get('antrian-review/{document}', [ReviewController::class, 'show'])->name('reviews.show');
        Route::post('antrian-review/{document}/keputusan', [ReviewController::class, 'decide'])->name('reviews.decide');
    });

    Route::middleware(['role:admin'])->prefix('admin')->name('admin.')->group(function () {
        Route::get('pengguna', [AdminUserController::class, 'index'])->name('users.index');
        Route::post('pengguna', [AdminUserController::class, 'store'])->name('users.store');
        Route::patch('pengguna/{user}', [AdminUserController::class, 'update'])->name('users.update');
        Route::post('pengguna/{user}/reset-password', [AdminUserController::class, 'sendPasswordReset'])
            ->name('users.reset-password');

        Route::get('master-tag', [AdminTagController::class, 'index'])->name('tags.index');
        Route::post('master-tag', [AdminTagController::class, 'store'])->name('tags.store');
        Route::patch('master-tag/{tag}', [AdminTagController::class, 'update'])->name('tags.update');

        Route::get('folder-akses/{folder?}', [AdminFolderAccessController::class, 'index'])->name('folder-access.index');
        Route::post('folder-akses', [AdminFolderAccessController::class, 'store'])->name('folder-access.store');
        Route::patch('folder-akses/{folder}', [AdminFolderAccessController::class, 'update'])->name('folder-access.update');
        Route::delete('folder-akses/{folder}', [AdminFolderAccessController::class, 'destroy'])->name('folder-access.destroy');
        Route::post('folder-akses/{folder}/akses', [AdminFolderAccessController::class, 'storeAccess'])->name('folder-access.access.store');
        Route::delete('folder-akses/{folder}/akses/{access}', [AdminFolderAccessController::class, 'destroyAccess'])->name('folder-access.access.destroy');

        Route::inertia('struktur-folder', 'placeholder', [
            'title' => 'Struktur Folder',
        ])->name('folders.index');

        Route::inertia('hak-akses', 'placeholder', [
            'title' => 'Hak Akses',
        ])->name('access.index');

        Route::get('trash', [AdminTrashController::class, 'index'])->name('trash.index');
        Route::post('trash/dokumen/{id}/pulihkan', [AdminTrashController::class, 'restoreDocument'])->name('trash.documents.restore');
        Route::delete('trash/dokumen/{id}', [AdminTrashController::class, 'forceDeleteDocument'])->name('trash.documents.force-delete');
        Route::post('trash/folder/{id}/pulihkan', [AdminTrashController::class, 'restoreFolder'])->name('trash.folders.restore');
        Route::delete('trash/folder/{id}', [AdminTrashController::class, 'forceDeleteFolder'])->name('trash.folders.force-delete');

        Route::get('audit-log', [AdminAuditLogController::class, 'index'])->name('audit-logs.index');
    });
});

require __DIR__.'/settings.php';
