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
            $table->string('checkout_fields_mode', 10)->default('global');
            $table->json('checkout_fields')->nullable();
        });
        Schema::table('orders', function (Blueprint $table): void {
            $table->json('checkout_field_snapshot')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn('checkout_field_snapshot'));
        Schema::table('landing_pages', fn (Blueprint $table) => $table->dropColumn(['checkout_fields_mode', 'checkout_fields']));
    }
};
