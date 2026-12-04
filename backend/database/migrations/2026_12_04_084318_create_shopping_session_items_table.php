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
        Schema::create('shopping_session_items', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('shopping_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shopping_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name', 160);
            $table->string('category', 60);
            $table->decimal('quantity', 9, 2);
            $table->string('unit', 24);
            $table->unsignedBigInteger('estimated_unit_cents');
            $table->unsignedBigInteger('actual_total_cents')->nullable();
            $table->string('status', 16)->default('pending');
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('shopping_session_items');
    }
};
