<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DemoUserSeeder extends Seeder
{
    /**
     * Seed development demo accounts for Admin, Manajer, and Staff roles.
     */
    public function run(): void
    {
        $now = now();

        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@filenta.test'],
            [
                'name' => 'Rina Hartono',
                'password' => Hash::make('password'),
                'email_verified_at' => $now,
            ],
        );
        $admin->forceFill([
            'is_system_admin' => true,
            'is_active' => true,
        ])->save();

        $manajer = User::query()->updateOrCreate(
            ['email' => 'manajer@filenta.test'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password'),
                'email_verified_at' => $now,
            ],
        );
        $manajer->forceFill([
            'is_system_admin' => false,
            'is_active' => true,
        ])->save();

        $staff = User::query()->updateOrCreate(
            ['email' => 'staff@filenta.test'],
            [
                'name' => 'Amelia Putri',
                'password' => Hash::make('password'),
                'email_verified_at' => $now,
            ],
        );
        $staff->forceFill([
            'is_system_admin' => false,
            'is_active' => true,
        ])->save();

        $existingFolder = DB::table('folders')
            ->whereNull('parent_id')
            ->where('name', 'Dokumen Umum')
            ->first();

        if ($existingFolder) {
            $folderId = $existingFolder->id;
        } else {
            $folderId = DB::table('folders')->insertGetId([
                'parent_id' => null,
                'name' => 'Dokumen Umum',
                'created_by' => $admin->id,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        DB::table('folder_access')->updateOrInsert(
            [
                'folder_id' => $folderId,
                'user_id' => $manajer->id,
            ],
            [
                'role' => 'manajer',
                'assigned_by' => $admin->id,
                'created_at' => $now,
            ],
        );

        DB::table('folder_access')->updateOrInsert(
            [
                'folder_id' => $folderId,
                'user_id' => $staff->id,
            ],
            [
                'role' => 'staff',
                'assigned_by' => $admin->id,
                'created_at' => $now,
            ],
        );
    }
}
