<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Database Update Guard Settings
    |--------------------------------------------------------------------------
    |
    | Set enforce_in_testing to true inside focused tests to verify the
    | WordPress-style schema guard and /system-update flow.
    |
    */
    'enforce_in_testing' => false,

    'lock_file' => 'framework/updater.lock',

    'marker_file' => 'framework/db_schema_revision',
];
