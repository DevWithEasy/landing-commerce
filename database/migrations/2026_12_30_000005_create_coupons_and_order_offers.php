<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coupons', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('type', 10); // percent, fixed
            $table->decimal('value', 12, 2);
            $table->decimal('max_discount', 12, 2)->nullable();
            $table->decimal('min_subtotal', 12, 2)->nullable();
            $table->unsignedInteger('usage_limit')->nullable();
            $table->unsignedInteger('per_customer_limit')->nullable();
            $table->unsignedInteger('used_count')->default(0);
            $table->foreignId('landing_page_id')->nullable()->constrained('landing_pages')->cascadeOnDelete();
            $table->dateTime('starts_at')->nullable();
            $table->dateTime('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->unsignedBigInteger('coupon_id')->nullable();
            $table->string('coupon_code', 40)->nullable();
            $table->dateTime('upsell_accepted_at')->nullable();
            $table->index(['coupon_id', 'customer_phone'], 'orders_coupon_customer_index');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex('orders_coupon_customer_index');
            $table->dropColumn(['coupon_id', 'coupon_code', 'upsell_accepted_at']);
        });
        Schema::dropIfExists('coupons');
    }
};
