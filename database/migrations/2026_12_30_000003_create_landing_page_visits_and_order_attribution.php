<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Daily totals only: no visitor, IP or device is stored.
        Schema::create('landing_page_visits', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('landing_page_id')->constrained('landing_pages')->cascadeOnDelete();
            $table->date('visit_date');
            $table->string('variant', 1)->default('');
            $table->string('source', 60);
            $table->unsignedInteger('views')->default(0);
            $table->unsignedInteger('visitors')->default(0);
            $table->unique(['landing_page_id', 'visit_date', 'variant', 'source'], 'landing_page_visits_unique');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->string('traffic_source', 60)->nullable();
            $table->json('attribution')->nullable();
            $table->string('landing_variant', 1)->nullable();
            $table->index(['landing_page_id', 'created_at'], 'orders_landing_page_created_index');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex('orders_landing_page_created_index');
            $table->dropColumn(['traffic_source', 'attribution', 'landing_variant']);
        });
        Schema::dropIfExists('landing_page_visits');
    }
};
