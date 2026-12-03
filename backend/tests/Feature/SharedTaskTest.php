<?php

namespace Tests\Feature;

use App\Models\Couple;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SharedTaskTest extends TestCase
{
    use RefreshDatabase;

    public function test_tasks_are_scoped_to_the_authenticated_users_couple(): void
    {
        [$user, $couple] = $this->createWorkspace();
        [$otherUser, $otherCouple] = $this->createWorkspace();
        $visible = Task::factory()->create(['couple_id' => $couple->id, 'created_by' => $user->id]);
        Task::factory()->create(['couple_id' => $otherCouple->id, 'created_by' => $otherUser->id]);
        $token = $user->createToken('test-device')->plainTextToken;

        $this->withToken($token)->getJson('/api/v1/tasks')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $visible->public_id);
    }

    public function test_guest_cannot_read_shared_tasks(): void
    {
        $this->getJson('/api/v1/tasks')->assertUnauthorized();
    }

    public function test_member_can_create_and_complete_a_shared_task(): void
    {
        [$user, $couple] = $this->createWorkspace();
        $token = $user->createToken('test-device')->plainTextToken;

        $created = $this->withToken($token)->postJson('/api/v1/tasks', [
            'title' => 'Plan our weekend',
            'priority' => 'high',
        ]);

        $created->assertCreated()->assertJsonPath('data.title', 'Plan our weekend')->assertJsonPath('data.status', 'open');
        $taskId = $created->json('data.id');
        $this->assertDatabaseHas('tasks', ['couple_id' => $couple->id, 'title' => 'Plan our weekend', 'status' => 'open']);

        $this->withToken($token)->patchJson('/api/v1/tasks/'.$taskId, ['status' => 'completed'])
            ->assertOk()->assertJsonPath('data.status', 'completed');

        $this->assertDatabaseHas('tasks', ['public_id' => $taskId, 'status' => 'completed']);
    }

    public function test_member_cannot_assign_a_task_to_someone_outside_their_couple(): void
    {
        [$user] = $this->createWorkspace();
        $outsider = User::factory()->create();
        $token = $user->createToken('test-device')->plainTextToken;

        $this->withToken($token)->postJson('/api/v1/tasks', ['title' => 'A private task', 'assigned_to' => $outsider->public_id])
            ->assertUnprocessable()->assertJsonValidationErrors('assigned_to');

        $this->assertDatabaseCount('tasks', 0);
    }

    public function test_member_cannot_learn_that_another_couples_task_exists(): void
    {
        [$user] = $this->createWorkspace();
        [$otherUser, $otherCouple] = $this->createWorkspace();
        $task = Task::factory()->create(['couple_id' => $otherCouple->id, 'created_by' => $otherUser->id]);
        $token = $user->createToken('test-device')->plainTextToken;

        $this->withToken($token)->patchJson('/api/v1/tasks/'.$task->public_id, ['title' => 'Changed'])
            ->assertNotFound();
    }

    /** @return array{User, Couple} */
    private function createWorkspace(): array
    {
        $user = User::factory()->create();
        $couple = Couple::create(['name' => 'A shared space']);
        $couple->members()->attach($user->id, ['role' => 'owner', 'joined_at' => now()]);

        return [$user, $couple];
    }
}
