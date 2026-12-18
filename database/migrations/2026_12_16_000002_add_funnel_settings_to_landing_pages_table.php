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
            $table->json('funnel_settings')->nullable()->after('checkout_fields');
        });
    }

    public function down(): void
    {
        Schema::table('landing_pages', fn (Blueprint $table) => $table->dropColumn('funnel_settings'));
    }
};
