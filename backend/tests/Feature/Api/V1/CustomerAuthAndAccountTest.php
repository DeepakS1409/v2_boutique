<?php

namespace Tests\Feature\Api\V1;

use App\Models\CustomerAddress;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerAuthAndAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_register_and_cannot_self_assign_admin_role(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Ananya Sharma',
            'email' => 'ananya@example.com',
            'mobile_number' => '+919876543210',
            'password' => 'Secret@123',
            'password_confirmation' => 'Secret@123',
            'role' => 'admin',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.email', 'ananya@example.com')
            ->assertJsonPath('data.user.role', 'customer')
            ->assertJsonStructure(['data' => ['user', 'token']]);

        // Duplicate email or mobile should fail with 422
        $dup = $this->postJson('/api/v1/auth/register', [
            'name' => 'Duplicate',
            'email' => 'ananya@example.com',
            'mobile_number' => '+919876543210',
            'password' => 'Secret@123',
            'password_confirmation' => 'Secret@123',
        ]);
        $dup->assertStatus(422)->assertJsonPath('success', false);
    }

    public function test_login_logout_me_and_revoked_token_behaviour(): void
    {
        User::create([
            'name' => 'Rohan Kapoor',
            'email' => 'rohan@example.com',
            'role' => 'customer',
            'password' => 'Secret@123',
        ]);

        // Invalid credentials
        $this->postJson('/api/v1/auth/login', [
            'email' => 'rohan@example.com',
            'password' => 'WrongPassword',
        ])->assertStatus(401);

        // Valid login
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'rohan@example.com',
            'password' => 'Secret@123',
        ]);
        $login->assertOk()->assertJsonPath('success', true);
        $token = $login->json('data.token');

        // /me with token
        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'rohan@example.com');

        // Logout revokes current token
        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);
    }

    public function test_password_reset_validation(): void
    {
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'not-an-email',
        ])->assertStatus(422);

        $this->postJson('/api/v1/auth/reset-password', [
            'token' => 'invalid-token',
            'email' => 'nobody@example.com',
            'password' => 'NewSecret@123',
            'password_confirmation' => 'NewSecret@123',
        ])->assertStatus(422);
    }

    public function test_profile_update_and_uniqueness_validation(): void
    {
        $user1 = User::create([
            'name' => 'Meera',
            'email' => 'meera@example.com',
            'mobile_number' => '+919111111111',
            'role' => 'customer',
            'password' => 'Secret@123',
        ]);
        User::create([
            'name' => 'Other',
            'email' => 'other@example.com',
            'mobile_number' => '+919222222222',
            'role' => 'customer',
            'password' => 'Secret@123',
        ]);

        $token = $user1->createToken('customer-api')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/account/profile')
            ->assertOk()
            ->assertJsonPath('data.email', 'meera@example.com');

        // Cannot take another user's email or mobile
        $this->withToken($token)
            ->putJson('/api/v1/account/profile', [
                'name' => 'Meera Updated',
                'email' => 'other@example.com',
                'mobile_number' => '+919222222222',
            ])
            ->assertStatus(422);

        $this->withToken($token)
            ->putJson('/api/v1/account/profile', [
                'name' => 'Meera Updated',
                'email' => 'meera.new@example.com',
                'mobile_number' => '+919333333333',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Meera Updated');
    }

    public function test_address_crud_ownership_and_default_switching(): void
    {
        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@example.com',
            'role' => 'customer',
            'password' => 'Secret@123',
        ]);
        $other = User::create([
            'name' => 'Other',
            'email' => 'other2@example.com',
            'role' => 'customer',
            'password' => 'Secret@123',
        ]);

        $ownerToken = $owner->createToken('customer-api')->plainTextToken;
        $otherToken = $other->createToken('customer-api')->plainTextToken;

        // First address becomes default automatically
        $first = $this->withToken($ownerToken)->postJson('/api/v1/account/addresses', [
            'full_name' => 'Owner Home',
            'mobile_number' => '+919876543210',
            'house_flat' => '12A',
            'street' => 'Park Street',
            'area' => 'Bandra',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pin_code' => '400050',
            'country' => 'India',
        ]);
        $first->assertCreated()->assertJsonPath('data.is_default', true);
        $firstId = $first->json('data.id');

        // Second address set as default unsets the first
        $second = $this->withToken($ownerToken)->postJson('/api/v1/account/addresses', [
            'full_name' => 'Owner Work',
            'mobile_number' => '+919876543210',
            'house_flat' => 'Floor 4',
            'street' => 'MG Road',
            'area' => 'Camp',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin_code' => '411001',
            'is_default' => true,
        ]);
        $second->assertCreated()->assertJsonPath('data.is_default', true);
        $secondId = $second->json('data.id');

        $this->assertFalse(CustomerAddress::find($firstId)->is_default);

        // Other user cannot view, update, or delete owner's address
        $this->app['auth']->forgetGuards();
        $this->withToken($otherToken)->getJson("/api/v1/account/addresses/{$firstId}")->assertNotFound();
        $this->withToken($otherToken)->deleteJson("/api/v1/account/addresses/{$firstId}")->assertNotFound();

        // Switch default back to first
        $this->app['auth']->forgetGuards();
        $this->withToken($ownerToken)
            ->patchJson("/api/v1/account/addresses/{$firstId}/default")
            ->assertOk()
            ->assertJsonPath('data.is_default', true);

        // Deleting default address promotes remaining address
        $this->withToken($ownerToken)
            ->deleteJson("/api/v1/account/addresses/{$firstId}")
            ->assertOk();

        $this->assertTrue(CustomerAddress::find($secondId)->is_default);
    }
}
