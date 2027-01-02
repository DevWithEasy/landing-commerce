<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Models;

use Illuminate\Database\Eloquent\Model;

/** One row of daily visit totals for a page, test variant and traffic source. */
class LandingPageVisit extends Model
{
    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['landing_page_id', 'visit_date', 'variant', 'source', 'views', 'visitors'];
}
