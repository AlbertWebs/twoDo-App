<?php

namespace Database\Factories;

use App\Models\Couple;
use App\Models\ShoppingList;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ShoppingList>
 */
class ShoppingListFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'couple_id' => Couple::factory(),
            'created_by' => User::factory(),
            'name' => fake()->words(3, true),
            'kind' => 'short_term',
            'budget_cents' => 50000,
        ];
    }
}
