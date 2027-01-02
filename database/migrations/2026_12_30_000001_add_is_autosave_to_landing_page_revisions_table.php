<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('landing_page_revisions', function (Blueprint $table): void {
            $table->boolean('is_autosave')->default(false)->after('revision_number');
        });
    }

    public function down(): void
    {
        Schema::table('landing_page_revisions', function (Blueprint $table): void {
            $table->dropColumn('is_autosave');
        });
    }
};
