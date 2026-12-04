<?php

namespace Database\Factories;

use App\Models\ShoppingList;
use App\Models\ShoppingSession;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ShoppingSession>
 */
class ShoppingSessionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'shopping_list_id' => ShoppingList::factory(),
            'started_by' => User::factory(),
            'status' => 'active',
            'budget_cents' => 50000,
        ];
    }
}
