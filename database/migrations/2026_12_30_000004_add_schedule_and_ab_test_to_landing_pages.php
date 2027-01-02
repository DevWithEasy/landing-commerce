<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('landing_pages', function (Blueprint $table): void {
            $table->dateTime('publish_at')->nullable();
            $table->dateTime('unpublish_at')->nullable();
            // Page B of a test run at this page's address. Results stay after the test ends.
            $table->unsignedBigInteger('ab_page_id')->nullable()->index();
            $table->unsignedTinyInteger('ab_split')->default(50);
            $table->dateTime('ab_started_at')->nullable();
            $table->dateTime('ab_ended_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('landing_pages', function (Blueprint $table): void {
            $table->dropIndex(['ab_page_id']);
            $table->dropColumn(['publish_at', 'unpublish_at', 'ab_page_id', 'ab_split', 'ab_started_at', 'ab_ended_at']);
        });
    }
};
