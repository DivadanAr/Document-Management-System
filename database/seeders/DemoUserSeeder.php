<?php

namespace Database\Seeders;

use App\Enums\AccessRole;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DemoUserSeeder extends Seeder
{
    /**
     * Seed development demo accounts for Admin, Manajer, Staff, and mixed-access testing.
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
            'role' => UserRole::Staff,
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
            'role' => UserRole::Manajer,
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
            'role' => UserRole::Staff,
            'is_system_admin' => false,
            'is_active' => true,
        ])->save();

        $campuran = User::query()->updateOrCreate(
            ['email' => 'campuran@filenta.test'],
            [
                'name' => 'Dimas Pratama',
                'password' => Hash::make('password'),
                'email_verified_at' => $now,
            ],
        );
        $campuran->forceFill([
            'role' => UserRole::Manajer,
            'is_system_admin' => false,
            'is_active' => true,
        ])->save();

        $generalFolderId = $this->findOrCreateRootFolder('Dokumen Umum', $admin->id, $now);
        $financeFolderId = $this->findOrCreateRootFolder('Keuangan', $admin->id, $now);

        $this->assignFolderAccess($generalFolderId, $manajer->id, AccessRole::Reviewer, $admin->id, $now);
        $this->assignFolderAccess($generalFolderId, $staff->id, AccessRole::Contributor, $admin->id, $now);

        // Aturan (d) dan (e): user ber-role 'manajer' berperan 'contributor' di satu folder dan 'reviewer' di folder lain
        $this->assignFolderAccess($generalFolderId, $campuran->id, AccessRole::Contributor, $admin->id, $now);
        $this->assignFolderAccess($financeFolderId, $campuran->id, AccessRole::Reviewer, $admin->id, $now);
    }

    private function findOrCreateRootFolder(string $name, int $createdBy, mixed $now): int
    {
        $existing = DB::table('folders')
            ->whereNull('parent_id')
            ->where('name', $name)
            ->first();

        if ($existing) {
            return (int) $existing->id;
        }

        return DB::table('folders')->insertGetId([
            'parent_id' => null,
            'name' => $name,
            'created_by' => $createdBy,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }

    private function assignFolderAccess(
        int $folderId,
        int $userId,
        AccessRole $role,
        int $assignedBy,
        mixed $now,
    ): void {
        DB::table('folder_access')->updateOrInsert(
            [
                'folder_id' => $folderId,
                'user_id' => $userId,
            ],
            [
                'role' => $role->value,
                'assigned_by' => $assignedBy,
                'created_at' => $now,
            ],
        );
    }
}
