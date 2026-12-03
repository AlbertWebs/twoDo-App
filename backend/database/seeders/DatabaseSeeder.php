<?php

namespace Database\Seeders;

use App\Models\Couple;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            return;
        }

        $admin = User::factory()->create([
            'name' => 'TwoDo Administrator',
            'email' => 'admin@twodo.local',
            'password' => 'ChangeMe!2026',
            'is_admin' => true,
        ]);

        $memberOne = User::factory()->create(['name' => 'Alex Morgan', 'email' => 'alex@example.test']);
        $memberTwo = User::factory()->create(['name' => 'Jordan Morgan', 'email' => 'jordan@example.test']);
        $couple = Couple::create(['name' => 'Alex & Jordan']);
        $couple->members()->attach([
            $memberOne->id => ['role' => 'owner', 'joined_at' => now()],
            $memberTwo->id => ['role' => 'member', 'joined_at' => now()],
        ]);

        Task::factory()->count(5)->create(['couple_id' => $couple->id, 'created_by' => $memberOne->id]);
        Task::factory()->completed()->create(['couple_id' => $couple->id, 'created_by' => $memberTwo->id, 'assigned_to' => $memberTwo->id]);
    }
}
