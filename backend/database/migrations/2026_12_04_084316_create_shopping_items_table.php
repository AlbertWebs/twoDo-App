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
        Schema::create('shopping_items', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('shopping_list_id')->constrained()->cascadeOnDelete();
            $table->string('name', 160);
            $table->string('category', 60)->default('Other');
            $table->decimal('quantity', 9, 2)->default(1);
            $table->string('unit', 24)->default('item');
            $table->unsignedBigInteger('estimated_unit_cents')->default(0);
            $table->unsignedBigInteger('last_actual_unit_cents')->nullable();
            $table->string('priority', 16)->default('normal');
            $table->string('preferred_shop', 120)->nullable();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->date('target_on')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('shopping_items');
    }
};
