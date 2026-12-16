<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;

uses(RefreshDatabase::class);

test('bengali admin preference localizes product and category validation', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn');

    $this->from('/admin/products/create')->post('/admin/products', [
        'title' => '',
        'regular_price' => -1,
    ])->assertSessionHasErrors([
        'title' => 'পণ্যের নাম দেওয়া আবশ্যক।',
        'regular_price' => 'নিয়মিত মূল্য কমপক্ষে 0 হতে হবে।',
    ]);

    $this->from('/admin/categories')->post('/admin/categories', ['name' => ''])
        ->assertSessionHasErrors(['name' => 'নাম দেওয়া আবশ্যক।']);
});

test('category hierarchy and media validation support bengali preference', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $root = Category::create(['name' => 'Root', 'slug' => 'root']);
    $child = Category::create(['name' => 'Child', 'slug' => 'child', 'parent_id' => $root->id]);
    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn');

    $this->from('/admin/categories')->post('/admin/categories', ['name' => 'Third level', 'parent_id' => $child->id])
        ->assertSessionHasErrors(['parent_id' => 'ক্যাটাগরি সর্বোচ্চ দুই স্তরের হতে পারে। সাবক্যাটাগরির অধীনে আরেকটি ক্যাটাগরি রাখা যায় না।']);

    $this->from('/admin/media')->post('/admin/media', ['images' => [UploadedFile::fake()->create('bad.txt', 1, 'text/plain')]])
        ->assertSessionHasErrors(['images.0' => 'শুধু JPEG, PNG ও WebP ছবি আপলোড করা যাবে।']);
});

test('english and unknown preferences retain original validation messages', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'en')
        ->from('/admin/media')->post('/admin/media', [])
        ->assertSessionHasErrors(['images' => 'Please choose at least one image to upload.']);

    $this->withUnencryptedCookie('admin_language', 'unexpected')
        ->from('/admin/media')->post('/admin/media', [])
        ->assertSessionHasErrors(['images' => 'Please choose at least one image to upload.']);
});


test('product image and matrix controller validation use the admin language without changing authorization', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $agent = User::factory()->create(['role' => 'fulfillment_agent']);
    $product = Product::create([
        'title' => 'Test product', 'slug' => 'validation-test-product',
        'regular_price' => 100, 'has_variants' => false, 'status' => 'active',
    ]);

    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn')
        ->from('/admin/products/'.$product->id.'/edit')->post('/admin/products/'.$product->id.'/images', [])
        ->assertSessionHasErrors(['image' => 'ছবি দেওয়া আবশ্যক।']);

    $this->from('/admin/products/create')->post('/admin/products/matrix-preview', [])
        ->assertSessionHasErrors(['attributes' => 'অ্যাট্রিবিউট দেওয়া আবশ্যক।']);

    $this->actingAs($agent)->post('/admin/products/'.$product->id.'/images', [])->assertForbidden();
    $this->actingAs($agent)->post('/admin/products/matrix-preview', [])->assertForbidden();
});
