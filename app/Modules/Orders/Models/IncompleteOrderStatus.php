<?php

declare(strict_types=1);

namespace App\Modules\Orders\Models;

final class IncompleteOrderStatus
{
    public const NEW = 'new';

    public const CONTACTED = 'contacted';

    public const CONVERTED = 'converted';

    public const DISCARDED = 'discarded';

    /**
     * @return list<string>
     */
    public static function all(): array
    {
        return [
            self::NEW,
            self::CONTACTED,
            self::CONVERTED,
            self::DISCARDED,
        ];
    }

    /**
     * @return list<string>
     */
    public static function openStatuses(): array
    {
        return [
            self::NEW,
            self::CONTACTED,
        ];
    }
}
