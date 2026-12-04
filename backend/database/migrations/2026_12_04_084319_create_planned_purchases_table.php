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
        Schema::create('planned_purchases', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('couple_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('name', 160);
            $table->string('image_path')->nullable();
            $table->unsignedBigInteger('estimated_cents')->default(0);
            $table->unsignedBigInteger('saved_cents')->default(0);
            $table->date('target_on')->nullable();
            $table->string('priority', 16)->default('normal');
            $table->string('supplier', 120)->nullable();
            $table->string('product_url')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('planned_purchases');
    }
};
