<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_sent_to_the_admin_sign_in_screen(): void
    {
        $this->get('/admin')->assertRedirect(route('admin.login'));
        $this->get('/admin/login')->assertOk()->assertSee('Sign in to your console');
    }

    public function test_only_administrators_can_open_the_console(): void
    {
        $member = User::factory()->create();

        $this->actingAs($member)->get('/admin')->assertForbidden();
    }

    public function test_administrator_can_open_the_overview(): void
    {
        $administrator = User::factory()->create(['is_admin' => true]);

        $this->actingAs($administrator)->get('/admin')->assertOk()->assertViewIs('admin.dashboard')->assertSee('Workspace activity');
    }

    public function test_member_directory_escapes_user_supplied_names(): void
    {
        $administrator = User::factory()->create(['is_admin' => true]);
        $dangerousName = '<script>alert("xss")</script>';
        User::factory()->create(['name' => $dangerousName]);

        $response = $this->actingAs($administrator)->get('/admin/members')->assertOk();

        $response->assertSee(e($dangerousName), false)->assertDontSee($dangerousName, false);
    }
}
