<?php

namespace Database\Factories;

use App\Models\ShoppingSession;
use App\Models\ShoppingSessionItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ShoppingSessionItem>
 */
class ShoppingSessionItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'shopping_session_id' => ShoppingSession::factory(),
            'name' => fake()->word(),
            'category' => 'Groceries',
            'quantity' => 1,
            'unit' => 'item',
            'estimated_unit_cents' => 500,
            'status' => 'pending',
        ];
    }
}
