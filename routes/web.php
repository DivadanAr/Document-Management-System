<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'active'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::inertia('dokumen', 'placeholder', [
        'title' => 'Dokumen',
    ])->name('documents.index');

    Route::inertia('notifikasi', 'placeholder', [
        'title' => 'Notifikasi',
    ])->name('notifications.index');

    Route::middleware(['role:manajer,admin'])->group(function () {
        Route::inertia('antrian-review', 'placeholder', [
            'title' => 'Antrian Review',
        ])->name('reviews.index');
    });

    Route::middleware(['role:admin'])->prefix('admin')->name('admin.')->group(function () {
        Route::inertia('pengguna', 'placeholder', [
            'title' => 'Pengguna',
        ])->name('users.index');

        Route::inertia('master-tag', 'placeholder', [
            'title' => 'Master Tag',
        ])->name('tags.index');

        Route::inertia('folder-akses', 'placeholder', [
            'title' => 'Folder & Akses',
        ])->name('folder-access.index');

        Route::inertia('struktur-folder', 'placeholder', [
            'title' => 'Struktur Folder',
        ])->name('folders.index');

        Route::inertia('hak-akses', 'placeholder', [
            'title' => 'Hak Akses',
        ])->name('access.index');

        Route::inertia('trash', 'placeholder', [
            'title' => 'Trash',
        ])->name('trash.index');

        Route::inertia('audit-log', 'placeholder', [
            'title' => 'Audit Log',
        ])->name('audit-logs.index');
    });
});

require __DIR__.'/settings.php';
