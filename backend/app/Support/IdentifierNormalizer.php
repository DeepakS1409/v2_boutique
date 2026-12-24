<?php

namespace App\Support;

class IdentifierNormalizer
{
    public static function normalizeEmail(string $email): string
    {
        return strtolower(trim($email));
    }

    public static function normalizeMobile(?string $rawMobile): ?string
    {
        if ($rawMobile === null) {
            return null;
        }

        $cleaned = preg_replace('/[\s\-()]/', '', trim($rawMobile)) ?? '';
        if ($cleaned === '') {
            return null;
        }

        // Handle Indian 10-digit, 0-prefixed, 91-prefixed, or +91-prefixed numbers consistently
        if (preg_match('/^\+91([6-9]\d{9})$/', $cleaned, $m)) {
            return '+91'.$m[1];
        }
        if (preg_match('/^91([6-9]\d{9})$/', $cleaned, $m)) {
            return '+91'.$m[1];
        }
        if (preg_match('/^0([6-9]\d{9})$/', $cleaned, $m)) {
            return '+91'.$m[1];
        }
        if (preg_match('/^([6-9]\d{9})$/', $cleaned, $m)) {
            return '+91'.$m[1];
        }

        return $cleaned;
    }

    public static function isEmail(string $identifier): bool
    {
        return str_contains(trim($identifier), '@');
    }
}
