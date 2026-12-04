<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('budget_expenses', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('couple_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shopping_session_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('amount_cents');
            $table->string('category', 60)->default('Shopping');
            $table->date('spent_on');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('budget_expenses');
    }
};
