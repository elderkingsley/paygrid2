<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expense_approvals', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('expense_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('workflow_level_id')->nullable()->constrained('approval_workflow_levels')->onDelete('set null');
            $table->foreignUuid('approver_id')->constrained('users')->onDelete('cascade');
            $table->integer('level_order');
            $table->enum('status', ['pending', 'approved', 'rejected', 'skipped'])->default('pending');
            $table->text('comments')->nullable();
            $table->timestamp('acted_at')->nullable();
            $table->timestamps();

            $table->unique(['expense_id', 'level_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expense_approvals');
    }
};
