<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('document_versions', function (Blueprint $table) {
            $table->unsignedInteger('page_count')->nullable()->after('file_size');
            $table->longText('ocr_text')->nullable()->after('change_notes');
            $table->string('ocr_status', 20)->default('none')->after('ocr_text');
            $table->string('ocr_language', 20)->nullable()->after('ocr_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('document_versions', function (Blueprint $table) {
            $table->dropColumn([
                'page_count',
                'ocr_text',
                'ocr_status',
                'ocr_language',
            ]);
        });
    }
};
