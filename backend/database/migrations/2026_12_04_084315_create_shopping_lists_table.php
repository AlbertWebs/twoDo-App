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
        Schema::create('shopping_lists', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('couple_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('kind', 20)->default('short_term');
            $table->unsignedBigInteger('budget_cents')->default(0);
            $table->string('recurrence', 20)->default('none');
            $table->unsignedSmallInteger('custom_interval_days')->nullable();
            $table->date('next_shopping_on')->nullable();
            $table->boolean('is_template')->default(false);
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['couple_id', 'archived_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('shopping_lists');
    }
};
