<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_workflows', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->string('name');
            $table->text('description')->nullable();
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('approval_workflow_levels', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('workflow_id')->constrained('approval_workflows')->onDelete('cascade');
            $table->integer('level_order');
            $table->string('name');
            $table->enum('approver_type', ['user', 'role', 'department_head', 'dynamic']);
            $table->uuid('approver_id')->nullable()->comment('For specific user');
            $table->string('approver_role')->nullable()->comment('For role-based approval');
            $table->decimal('min_amount', 15, 2)->nullable();
            $table->decimal('max_amount', 15, 2)->nullable();
            $table->foreignUuid('department_id')->nullable()->constrained()->onDelete('set null');
            $table->boolean('is_required')->default(true);
            $table->boolean('can_skip_if_same_as_previous')->default(false);
            $table->timestamps();

            $table->unique(['workflow_id', 'level_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_workflow_levels');
        Schema::dropIfExists('approval_workflows');
    }
};
