<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Models;

use Illuminate\Database\Eloquent\Model;

/** A builder block (with its children) kept for reuse on any landing page. */
class SavedSection extends Model
{
    /** @var list<string> */
    protected $fillable = ['name', 'block', 'created_by'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['block' => 'array'];
    }
}
