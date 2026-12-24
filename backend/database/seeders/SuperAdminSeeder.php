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
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->command?->error('Skipped SuperAdminSeeder: SUPER_ADMIN_EMAIL is not a valid email address.');
            return;
        }

        if (strlen((string) $rawPassword) < 8) {
            $this->command?->error('Skipped SuperAdminSeeder: SUPER_ADMIN_PASSWORD must be at least 8 characters.');
            return;
        }

        $mobile = $rawMobile !== null && trim((string) $rawMobile) !== ''
            ? IdentifierNormalizer::normalizeMobile((string) $rawMobile)
            : null;

        // 1. Ensure only one Super Admin exists
        $existingSuperAdmin = User::on('mongodb')->where('role', 'super_admin')->first();
        if ($existingSuperAdmin) {
            $this->command?->info('Super Admin already exists. Skipping without modifying existing account.');
            return;
        }

        // 2. Ensure we never overwrite or conflict with an existing user (e.g. customer) by email or mobile
        $existingByEmail = User::on('mongodb')->where('email', $email)->first();
        if ($existingByEmail) {
            $this->command?->warn(
                "Skipped SuperAdminSeeder: an account ({$existingByEmail->role}) already exists with that email. Existing account was not modified."
            );
            return;
        }

        if ($mobile !== null) {
            $existingByMobile = User::on('mongodb')->where('mobile_number', $mobile)->first();
            if ($existingByMobile) {
                $this->command?->warn(
                    "Skipped SuperAdminSeeder: an account ({$existingByMobile->role}) already exists with that mobile number. Existing account was not modified."
                );
                return;
            }
        }

        User::on('mongodb')->create([
            'name' => $name !== '' ? $name : 'V2 Super Admin',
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
