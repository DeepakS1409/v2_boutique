<?php

namespace Database\Seeders;

use App\Models\User;
use App\Support\IdentifierNormalizer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $rawEmail = env('SUPER_ADMIN_EMAIL');
        $rawMobile = env('SUPER_ADMIN_MOBILE');
        $rawPassword = env('SUPER_ADMIN_PASSWORD');
        $name = trim((string) env('SUPER_ADMIN_NAME', 'V2 Super Admin'));

        if (! $rawEmail || ! $rawPassword) {
            $this->command?->warn(
                'Skipped SuperAdminSeeder: set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in backend/.env to create the initial Super Admin.'
            );
            return;
        }

        $email = IdentifierNormalizer::normalizeEmail((string) $rawEmail);
        $mobile = IdentifierNormalizer::normalizeMobile($rawMobile ? (string) $rawMobile : null);

        $existingSuperAdmin = User::where('role', 'super_admin')->first();
        if ($existingSuperAdmin) {
            $this->command?->info('Super Admin already exists. Skipping without modifying existing account.');
            return;
        }

        $existingByIdentifier = User::where('email', $email)
            ->when($mobile, fn ($q) => $q->orWhere('mobile_number', $mobile))
            ->first();

        if ($existingByIdentifier) {
            $this->command?->warn('An account with that email or mobile already exists. Skipping without overwriting.');
            return;
        }

        User::create([
            'name' => $name ?: 'V2 Super Admin',
            'email' => $email,
            'mobile_number' => $mobile,
            'password' => Hash::make((string) $rawPassword),
            'role' => 'super_admin',
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $this->command?->info('Initial Super Admin created in MongoDB users collection.');
    }
}
