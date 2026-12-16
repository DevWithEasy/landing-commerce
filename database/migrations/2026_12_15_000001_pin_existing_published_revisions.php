<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Older public rendering fell back to the latest revision when no live
        // pointer existed. Pin that same visible snapshot before removing the fallback.
        DB::table('landing_pages')->where('status', 'published')->whereNull('published_revision_id')
            ->orderBy('id')->chunkById(100, function ($pages): void {
                foreach ($pages as $page) {
                    $id = DB::table('landing_page_revisions')->where('landing_page_id', $page->id)
                        ->orderByDesc('revision_number')->value('id');
                    if ($id !== null) {
                        DB::table('landing_pages')->where('id', $page->id)->where('status', 'published')
                            ->whereNull('published_revision_id')->update(['published_revision_id' => $id]);
                    }
                }
            });
    }

    public function down(): void
    {
        // Do not erase a live pointer or overwrite subsequent publications.
    }
};
