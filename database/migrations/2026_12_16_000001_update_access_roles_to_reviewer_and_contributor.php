<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $driver = DB::getDriverName();

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            foreach (['folder_access', 'document_access'] as $table) {
                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `role` ENUM('manajer', 'staff', 'reviewer', 'contributor') NOT NULL");
                DB::table($table)->where('role', 'manajer')->update(['role' => 'reviewer']);
                DB::table($table)->where('role', 'staff')->update(['role' => 'contributor']);
                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `role` ENUM('reviewer', 'contributor') NOT NULL");
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $driver = DB::getDriverName();

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            foreach (['folder_access', 'document_access'] as $table) {
                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `role` ENUM('manajer', 'staff', 'reviewer', 'contributor') NOT NULL");
                DB::table($table)->where('role', 'reviewer')->update(['role' => 'manajer']);
                DB::table($table)->where('role', 'contributor')->update(['role' => 'staff']);
                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `role` ENUM('manajer', 'staff') NOT NULL");
            }
        }
    }
};
