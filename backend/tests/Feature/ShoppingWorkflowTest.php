<?php

namespace Tests\Feature;

use App\Models\Couple;
use App\Models\ShoppingList;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ShoppingWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_monthly_list_can_be_shopped_finished_and_reused_without_duplicate_expense(): void
    {
        $user = User::factory()->create();
        $couple = Couple::create(['name' => 'Our home']);
        $couple->members()->attach($user->id, ['role' => 'owner', 'joined_at' => now()]);
        $this->withToken($user->createToken('phone')->plainTextToken);
        $list = $this->postJson('/api/v1/shopping/lists', ['name' => 'Monthly shopping', 'budget_cents' => 500000, 'recurrence' => 'monthly']);
        $list->assertCreated();
        $id = $list->json('data.id');
        $this->postJson("/api/v1/shopping/lists/$id/items", ['name' => 'Rice', 'quantity' => 2, 'estimated_unit_cents' => 10000])->assertCreated();
        $this->postJson("/api/v1/shopping/lists/$id/items", ['name' => 'Milk', 'quantity' => 1, 'estimated_unit_cents' => 5000])->assertCreated();
        $session = $this->postJson("/api/v1/shopping/lists/$id/sessions");
        $session->assertCreated()->assertJsonPath('data.estimated_cents', 25000)->assertJsonCount(2, 'data.items');
        $sessionId = $session->json('data.id');
        Storage::fake('local');
        $this->post("/api/v1/shopping/sessions/$sessionId/receipt", ['receipt' => UploadedFile::fake()->create('receipt.pdf', 100, 'application/pdf')], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.receipt_uploaded', true);
        $this->get("/api/v1/shopping/sessions/$sessionId/receipt")->assertOk();
        $itemId = $session->json('data.items.0.id');
        $this->patchJson("/api/v1/shopping/sessions/$sessionId/items/$itemId", ['status' => 'purchased', 'actual_total_cents' => 22000])->assertOk()->assertJsonPath('data.actual_cents', 22000);
        $this->postJson("/api/v1/shopping/sessions/$sessionId/finish", ['record_expense' => true, 'carry_forward' => true])->assertOk()->assertJsonPath('data.status', 'completed');
        $this->assertDatabaseHas('budget_expenses', ['couple_id' => $couple->id, 'amount_cents' => 22000]);
        $this->postJson("/api/v1/shopping/sessions/$sessionId/finish", ['record_expense' => true, 'carry_forward' => true])->assertStatus(409);
        $this->assertDatabaseCount('budget_expenses', 1);
        $again = $this->postJson("/api/v1/shopping/lists/$id/sessions");
        $again->assertCreated()->assertJsonPath('data.purchased_count', 0)->assertJsonCount(2, 'data.items');
        $this->assertNotSame($sessionId, $again->json('data.id'));
    }

    public function test_another_couple_cannot_read_a_private_list(): void
    {
        $owner = User::factory()->create();
        $couple = Couple::create(['name' => 'Owner']);
        $couple->members()->attach($owner->id, ['role' => 'owner', 'joined_at' => now()]);
        $list = ShoppingList::create(['couple_id' => $couple->id, 'created_by' => $owner->id, 'name' => 'Private']);
        $other = User::factory()->create();
        $otherCouple = Couple::create(['name' => 'Other']);
        $otherCouple->members()->attach($other->id, ['role' => 'owner', 'joined_at' => now()]);
        $this->withToken($other->createToken('phone')->plainTextToken);
        $this->patchJson('/api/v1/shopping/lists/'.$list->public_id, ['name' => 'Wrong'])->assertNotFound();
        $this->postJson('/api/v1/shopping/lists/'.$list->public_id.'/sessions')->assertNotFound();

        $this->getJson('/api/v1/shopping/lists')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_partner_changes_appear_in_an_active_trip_and_old_history_survives_list_removal(): void
    {
        $first = User::factory()->create();
        $partner = User::factory()->create();
        $couple = Couple::factory()->create();
        $couple->members()->attach($first->id, ['role' => 'owner', 'joined_at' => now()]);
        $couple->members()->attach($partner->id, ['role' => 'member', 'joined_at' => now()]);
        $this->withToken($first->createToken('first phone')->plainTextToken);
        $list = $this->postJson('/api/v1/shopping/lists', ['name' => 'Groceries', 'budget_cents' => 5000, 'recurrence' => 'weekly', 'next_shopping_on' => now()->subDay()->toDateString()])->assertCreated();
        $listId = $list->json('data.id');
        $session = $this->postJson("/api/v1/shopping/lists/$listId/sessions")->assertCreated();
        $sessionId = $session->json('data.id');

        $this->withToken($partner->createToken('partner phone')->plainTextToken);
        $item = $this->postJson("/api/v1/shopping/lists/$listId/items", ['name' => 'Bread', 'quantity' => 2, 'estimated_unit_cents' => 250])->assertCreated();
        $itemId = $item->json('data.id');
        $this->patchJson("/api/v1/shopping/lists/$listId/items/$itemId", ['quantity' => 3])->assertOk();
        $trip = $this->getJson("/api/v1/shopping/sessions/$sessionId")->assertOk()->assertJsonCount(1, 'data.items');
        $this->assertEquals(3, $trip->json('data.items.0.quantity'));
        $sessionItemId = $trip->json('data.items.0.id');
        $this->patchJson("/api/v1/shopping/sessions/$sessionId/items/$sessionItemId", ['status' => 'purchased', 'actual_total_cents' => 900])->assertOk();
        $this->postJson("/api/v1/shopping/sessions/$sessionId/finish", ['record_expense' => true, 'carry_forward' => true])->assertOk();
        $this->getJson('/api/v1/shopping/lists')->assertOk()->assertJsonPath('data.0.next_shopping_on', now()->addDays(6)->toDateString());
        $this->getJson('/api/v1/shopping/suggestions')->assertOk()->assertJsonPath('data.0.last_actual_unit_cents', 300);
        $this->deleteJson("/api/v1/shopping/lists/$listId")->assertNoContent();
        $this->getJson('/api/v1/shopping/lists')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/shopping/history')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.actual_cents', 900);
        $this->assertDatabaseCount('budget_expenses', 1);
    }

    public function test_partners_can_contribute_to_a_future_purchase_without_losing_the_savings_history(): void
    {
        $first = User::factory()->create();
        $partner = User::factory()->create();
        $couple = Couple::factory()->create();
        $couple->members()->attach($first->id, ['role' => 'owner', 'joined_at' => now()]);
        $couple->members()->attach($partner->id, ['role' => 'member', 'joined_at' => now()]);
        $this->withToken($first->createToken('first phone')->plainTextToken);
        $planned = $this->postJson('/api/v1/shopping/planned', ['name' => 'Fridge', 'estimated_cents' => 120000, 'saved_cents' => 20000])->assertCreated()->assertJsonPath('data.outstanding_cents', 100000)->assertJsonCount(1, 'data.contributions');
        $id = $planned->json('data.id');
        $this->withToken($partner->createToken('partner phone')->plainTextToken);
        $this->postJson("/api/v1/shopping/planned/$id/contributions", ['amount_cents' => 30000])->assertOk()->assertJsonPath('data.saved_cents', 50000)->assertJsonPath('data.outstanding_cents', 70000)->assertJsonCount(2, 'data.contributions');
        $this->patchJson("/api/v1/shopping/planned/$id", ['name' => 'Kitchen fridge'])->assertOk()->assertJsonPath('data.saved_cents', 50000);
        $this->assertDatabaseCount('planned_purchase_contributions', 2);
    }
}
