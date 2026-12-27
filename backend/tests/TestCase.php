<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $mongoDb = (string) config('database.connections.mongodb.database');
        if ($mongoDb === 'v2_boutique' || $this->app->environment('production')) {
            throw new RuntimeException(
                "Safety abort: PHPUnit must never run against production database '{$mongoDb}'."
            );
        }
    }
}
