<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_a_user_and_private_couple_workspace(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Taylor Lee',
            'email' => 'taylor@example.test',
            'password' => 'A-secure-password-42',
            'password_confirmation' => 'A-secure-password-42',
        ]);

        $response->assertCreated()->assertJsonPath('user.name', 'Taylor Lee')->assertJsonPath('user.email', 'taylor@example.test')->assertJsonStructure(['token', 'couple_id']);

        $user = User::where('email', 'taylor@example.test')->firstOrFail();
        $this->assertDatabaseHas('couple_members', ['user_id' => $user->id, 'role' => 'owner']);
        $this->assertDatabaseCount('couples', 1);
    }

    public function test_login_issues_a_personal_access_token(): void
    {
        $user = User::factory()->create(['password' => 'correct-password-42']);

        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'correct-password-42'])
            ->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);

        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_invalid_credentials_are_rejected(): void
    {
        $this->postJson('/api/v1/auth/login', ['email' => 'missing@example.test', 'password' => 'incorrect-password'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_authenticated_user_can_revoke_the_current_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-device')->plainTextToken;

        $this->withToken($token)->deleteJson('/api/v1/auth/logout')->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
