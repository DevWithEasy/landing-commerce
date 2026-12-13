<?php

declare(strict_types=1);

namespace App\Modules\Ai\Exceptions;

class GeminiHttpException extends AiGenerationException
{
    public function __construct(string $message, int $status, private readonly int $upstreamStatus)
    {
        parent::__construct($message, $status);
    }

    public function upstreamStatus(): int
    {
        return $this->upstreamStatus;
    }
}
