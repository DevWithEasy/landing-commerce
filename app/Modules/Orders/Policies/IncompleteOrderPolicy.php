<?php

declare(strict_types=1);

namespace App\Modules\Orders\Policies;

use App\Models\User;
use App\Modules\Orders\Models\IncompleteOrder;

class IncompleteOrderPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->canManageOrders();
    }

    public function view(User $user, IncompleteOrder $incompleteOrder): bool
    {
        return $user->canManageOrders();
    }

    public function update(User $user, IncompleteOrder $incompleteOrder): bool
    {
        return $user->canManageOrders();
    }

    public function convert(User $user, IncompleteOrder $incompleteOrder): bool
    {
        return $user->canManageOrders();
    }

    public function delete(User $user, IncompleteOrder $incompleteOrder): bool
    {
        return $user->canManageOrders();
    }
}
