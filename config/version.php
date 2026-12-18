<?php

declare(strict_types=1);

return [
    'name' => 'Landing Commerce Starter Kit',
    'version' => '1.0.0',

    /*
    |--------------------------------------------------------------------------
    | Schema Revision & WordPress-Style Auto-Guard
    |--------------------------------------------------------------------------
    |
    | Increment `schema_revision` whenever a new release adds database
    | migrations. On existing installations, EnsureDatabaseUpToDateMiddleware
    | compares the installed marker against both this revision and the
    | migrations directory so pending schema changes are routed safely to
    | /system-update without crashing live storefront requests.
    |
    */
    'schema_revision' => 39,
];
