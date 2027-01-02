<?php

use App\Modules\Ai\Controllers\AiDesignController;
use App\Modules\Auth\Controllers\AuthController;
use App\Modules\Catalog\Controllers\CategoryController;
use App\Modules\Catalog\Controllers\ProductController;
use App\Modules\Catalog\Controllers\ProductImageController;
use App\Modules\Catalog\Controllers\SliderController;
use App\Modules\Checkout\Controllers\CheckoutFieldSettingsController;
use App\Modules\Dashboard\Controllers\DashboardController;
use App\Modules\Media\Controllers\MediaController;
use App\Modules\Orders\Controllers\IncompleteOrderController;
use App\Modules\Orders\Controllers\OrderController;
use App\Modules\Orders\Controllers\OrderCourierController;
use App\Modules\Orders\Controllers\OrderFraudController;
use App\Modules\PageBuilder\Controllers\LandingPageBuilderController;
use App\Modules\PageBuilder\Controllers\LandingPageController;
use App\Modules\PageBuilder\Controllers\LandingPageExperimentController;
use App\Modules\PageBuilder\Controllers\LandingPageReportController;
use App\Modules\PageBuilder\Controllers\LandingPageRevisionController;
use App\Modules\PageBuilder\Controllers\PolicyPageController;
use App\Modules\PageBuilder\Controllers\SavedSectionController;
use App\Modules\Payments\Controllers\PaymentMethodController;
use App\Modules\Promotions\Controllers\CouponController;
use App\Modules\Settings\Controllers\AppearanceController;
use App\Modules\Settings\Controllers\HeaderFooterController;
use App\Modules\Settings\Controllers\SettingController;
use App\Modules\Settings\Controllers\StorefrontCustomizerController;
use App\Modules\Settings\Controllers\ThemePresetController;
use App\Modules\Shipping\Controllers\ShippingMethodController;
use App\Modules\Sms\Controllers\OrderSmsController;
use App\Modules\SystemUpdate\Controllers\AdminSystemUpdateController;
use App\Modules\Tracking\Controllers\TrackingSettingsController;
use Illuminate\Support\Facades\Route;

// Authentication & Session Routes (with brute-force rate limiting)
Route::middleware(['web'])->group(function () {
    Route::get('login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1')->name('login.attempt');
    Route::post('logout', [AuthController::class, 'logout'])->name('logout');
});

Route::middleware(['web', 'auth:web'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('checkout-fields', [CheckoutFieldSettingsController::class, 'index'])->name('checkout-fields.index');
    Route::post('checkout-fields', [CheckoutFieldSettingsController::class, 'update'])->name('checkout-fields.update');

    Route::post('logout', [AuthController::class, 'logout'])->name('logout');

    Route::post('products/matrix-preview', [ProductController::class, 'previewMatrix'])
        ->name('products.matrix-preview');

    Route::post('products/{product}/duplicate', [ProductController::class, 'duplicate'])
        ->name('products.duplicate');

    Route::resource('products', ProductController::class);

    // Category Management
    Route::post('categories/{category}/toggle', [CategoryController::class, 'toggle'])
        ->name('categories.toggle');
    Route::resource('categories', CategoryController::class)->except(['create', 'show', 'edit']);

    Route::post('products/{product}/images', [ProductImageController::class, 'store'])
        ->name('products.images.store');
    Route::delete('products/{product}/images/{image}', [ProductImageController::class, 'destroy'])
        ->name('products.images.destroy');
    Route::post('products/{product}/images/{image}/primary', [ProductImageController::class, 'setPrimary'])
        ->name('products.images.primary');

    // Shared Media Library
    Route::get('media/picker', [MediaController::class, 'picker'])->name('media.picker');
    Route::get('media', [MediaController::class, 'index'])->name('media.index');
    Route::post('media', [MediaController::class, 'store'])->name('media.store');
    Route::delete('media', [MediaController::class, 'destroy'])->name('media.destroy');

    // Orders & Fulfillment Pipeline
    Route::get('orders/export', [OrderController::class, 'export'])->name('orders.export');
    Route::post('orders/bulk-transition', [OrderController::class, 'bulkTransition'])->name('orders.bulk-transition');
    Route::post('orders/bulk-delete', [OrderController::class, 'bulkDestroy'])->name('orders.bulk-destroy');
    Route::get('orders/{order}/invoice', [OrderController::class, 'invoice'])->name('orders.invoice');
    Route::post('orders/{order}/transition', [OrderController::class, 'transition'])->name('orders.transition');
    Route::post('orders/{order}/payment-status', [OrderController::class, 'updatePaymentStatus'])->name('orders.payment-status');
    Route::post('orders/{order}/courier/dispatch', [OrderCourierController::class, 'dispatchOrder'])->name('orders.courier.dispatch');
    Route::post('orders/{order}/courier/track', [OrderCourierController::class, 'trackOrder'])->name('orders.courier.track');
    Route::post('orders/{order}/sms/send', [OrderSmsController::class, 'sendOrderSms'])->name('orders.sms.send');
    Route::post('orders/{order}/fraud/phone', [OrderFraudController::class, 'togglePhone'])->name('orders.fraud.phone');
    Route::post('orders/{order}/fraud/ip', [OrderFraudController::class, 'toggleIp'])->name('orders.fraud.ip');
    Route::resource('orders', OrderController::class)->only(['index', 'show', 'destroy']);

    // Incomplete Orders (Abandoned Checkout Leads)
    Route::get('incomplete-orders', [IncompleteOrderController::class, 'index'])->name('incomplete-orders.index');
    Route::patch('incomplete-orders/{incompleteOrder}', [IncompleteOrderController::class, 'update'])->name('incomplete-orders.update');
    Route::post('incomplete-orders/{incompleteOrder}/convert', [IncompleteOrderController::class, 'convert'])->name('incomplete-orders.convert');
    Route::post('incomplete-orders/bulk-delete', [IncompleteOrderController::class, 'bulkDestroy'])->name('incomplete-orders.bulk-destroy');
    Route::delete('incomplete-orders/{incompleteOrder}', [IncompleteOrderController::class, 'destroy'])->name('incomplete-orders.destroy');

    // Page Builder & Landing Pages Management
    Route::post('landing-pages/{landing_page}/duplicate', [LandingPageController::class, 'duplicate'])
        ->name('landing-pages.duplicate');
    Route::get('saved-sections', [SavedSectionController::class, 'index'])->name('saved-sections.index');
    Route::post('saved-sections', [SavedSectionController::class, 'store'])->middleware('throttle:30,1')->name('saved-sections.store');
    Route::delete('saved-sections/{saved_section}', [SavedSectionController::class, 'destroy'])->name('saved-sections.destroy');
    Route::get('landing-pages/{landing_page}/report', [LandingPageReportController::class, 'show'])
        ->name('landing-pages.report');
    Route::post('landing-pages/{landing_page}/ab-test', [LandingPageExperimentController::class, 'store'])->name('landing-pages.ab-test.start');
    Route::delete('landing-pages/{landing_page}/ab-test', [LandingPageExperimentController::class, 'destroy'])->name('landing-pages.ab-test.stop');
    Route::post('landing-pages/{landing_page}/publish', [LandingPageController::class, 'publish'])
        ->name('landing-pages.publish');
    Route::post('landing-pages/{landing_page}/unpublish', [LandingPageController::class, 'unpublish'])
        ->name('landing-pages.unpublish');
    Route::get('landing-pages/{landing_page}/builder', [LandingPageBuilderController::class, 'edit'])
        ->name('landing-pages.builder');
    Route::post('landing-pages/{landing_page}/revisions', [LandingPageRevisionController::class, 'store'])
        ->name('landing-pages.revisions.store');
    Route::post('landing-pages/{landing_page}/revisions/{revision}/restore', [LandingPageRevisionController::class, 'restore'])
        ->name('landing-pages.revisions.restore');
    Route::patch('landing-pages/{landing_page}/funnel', [LandingPageController::class, 'updateFunnel'])->name('landing-pages.funnel.update');
    Route::resource('landing-pages', LandingPageController::class)->except(['create', 'show', 'edit']);

    // AI Design Generator (customer-owned Gemini key; returns validated blocks only)
    Route::post('ai/generate-design', [AiDesignController::class, 'generate'])
        ->middleware('throttle:6,1')
        ->name('ai.generate-design');

    // Policy & Content Pages Management
    Route::post('pages/{page}/toggle', [PolicyPageController::class, 'toggle'])
        ->name('pages.toggle');
    Route::resource('pages', PolicyPageController::class)->except(['create', 'show', 'edit']);

    // Appearance & Storefront Theme Customization
    Route::get('appearance/header-footer', [HeaderFooterController::class, 'edit'])->name('appearance.header-footer.edit');
    Route::post('appearance/header-footer', [HeaderFooterController::class, 'update'])->name('appearance.header-footer.update');
    Route::post('appearance/header-footer/reset', [HeaderFooterController::class, 'reset'])->name('appearance.header-footer.reset');
    Route::get('appearance/storefront', [StorefrontCustomizerController::class, 'edit'])->name('appearance.storefront.edit');
    Route::post('appearance/storefront', [StorefrontCustomizerController::class, 'update'])->name('appearance.storefront.update');
    Route::post('appearance/storefront/reset', [StorefrontCustomizerController::class, 'reset'])->name('appearance.storefront.reset');
    Route::get('appearance/presets', [ThemePresetController::class, 'index'])->name('appearance.presets.index');
    Route::post('appearance/presets/apply', [ThemePresetController::class, 'apply'])->name('appearance.presets.apply');
    Route::post('appearance/presets/undo', [ThemePresetController::class, 'undo'])->name('appearance.presets.undo');
    Route::get('appearance/theme', [AppearanceController::class, 'index'])->name('appearance.theme');
    Route::post('appearance/theme', [AppearanceController::class, 'update'])->name('appearance.theme.update');

    // Hero Sliders Management
    Route::post('sliders/default-hero', [SliderController::class, 'updateDefaultHero'])
        ->name('sliders.default-hero');
    Route::post('sliders/promo-banners', [SliderController::class, 'updatePromoBanners'])
        ->name('sliders.promo-banners');
    Route::post('sliders/{slider}/toggle', [SliderController::class, 'toggle'])
        ->name('sliders.toggle');
    Route::resource('sliders', SliderController::class)->except(['create', 'show', 'edit']);

    // Settings & Integration Credentials Management
    Route::get('settings', [SettingController::class, 'index'])->name('settings.index');
    Route::post('settings', [SettingController::class, 'update'])->name('settings.update');
    Route::post('couriers/test-connection', [SettingController::class, 'testCourierConnection'])
        ->middleware('throttle:10,1')
        ->name('couriers.test-connection');

    // AI Settings Connection Test & Explicit Key Removal
    Route::post('ai/test-connection', [AiDesignController::class, 'testConnection'])
        ->middleware('throttle:5,1')
        ->name('ai.test-connection');
    Route::delete('ai/key', [AiDesignController::class, 'removeKey'])
        ->middleware('throttle:5,1')
        ->name('ai.key.destroy');

    // Marketing Pixels & Analytics Tracking Management
    Route::get('tracking', [TrackingSettingsController::class, 'index'])->name('tracking.index');
    Route::post('tracking', [TrackingSettingsController::class, 'update'])->name('tracking.update');
    Route::post('tracking/landing-pages/{landing_page}', [TrackingSettingsController::class, 'updatePage'])->name('tracking.page.update');

    // Shipping Methods Management
    Route::post('shipping-methods/{shipping_method}/toggle', [ShippingMethodController::class, 'toggle'])
        ->name('shipping-methods.toggle');
    Route::resource('shipping-methods', ShippingMethodController::class)->except(['create', 'show', 'edit']);

    // Payment Methods Management
    Route::resource('coupons', CouponController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::post('payment-methods/{payment_method}/toggle', [PaymentMethodController::class, 'toggle'])
        ->name('payment-methods.toggle');
    Route::resource('payment-methods', PaymentMethodController::class)->except(['create', 'show', 'edit']);

    // Zero-SSH System Backup, Database Migration & cPanel Package Update Center
    Route::get('system-update', [AdminSystemUpdateController::class, 'index'])
        ->name('system-update.index');
    Route::post('system-update/backup', [AdminSystemUpdateController::class, 'createBackup'])
        ->name('system-update.backup');
    Route::get('system-update/backups/{filename}', [AdminSystemUpdateController::class, 'downloadBackup'])
        ->name('system-update.backups.download');
    Route::post('system-update/migrate', [AdminSystemUpdateController::class, 'runMigrations'])
        ->name('system-update.migrate');
    Route::post('system-update/upload', [AdminSystemUpdateController::class, 'uploadPackage'])
        ->name('system-update.upload');
    Route::post('system-update/storage-link', [AdminSystemUpdateController::class, 'ensureStorageLink'])
        ->name('system-update.storage-link');
});
