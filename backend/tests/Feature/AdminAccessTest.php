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

    public function test_admin_can_access_module_directory_and_shared_workspace_data_pages(): void
    {
        $administrator = User::factory()->create(['is_admin' => true]);
        $this->actingAs($administrator)->get('/admin/modules')->assertOk()->assertSee('Sex Planner & Intimacy Settings');
        $this->get('/admin/couples')->assertOk()->assertSee('Shared workspaces');
        $this->get('/admin/shopping')->assertOk()->assertSee('Shopping Planner');
        $this->get('/admin/budget')->assertOk()->assertSee('Expense ledger');
    }

    public function test_health_page_reports_component_checks_and_json_status(): void
    {
        $this->get('/up')->assertOk()->assertSee('System health')->assertSee('Database')->assertSee('Cache')->assertSee('Storage');
        $this->getJson('/up')->assertOk()->assertJsonPath('status', 'healthy')->assertJsonStructure(['checked_at', 'checks' => ['database', 'cache', 'storage'], 'configuration']);
    }

    public function test_admin_header_menu_exposes_core_console_destinations(): void
    {
        $administrator = User::factory()->create(['is_admin' => true]);

        $this->actingAs($administrator)->get('/admin')
            ->assertOk()
            ->assertSee('Open admin links and account menu')
            ->assertSee(route('admin.modules'), false)
            ->assertSee(route('admin.shopping'), false)
            ->assertSee(route('admin.budget'), false)
            ->assertSee('Sign out');
    }
}
