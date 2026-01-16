<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recurring_expense_templates', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->string('title');
            $table->text('description')->nullable();
            $table->foreignUuid('department_id')->nullable()->constrained()->onDelete('set null');
            $table->enum('beneficiary_type', ['employee', 'vendor'])->nullable();
            $table->uuid('beneficiary_id')->nullable();
            $table->decimal('estimated_amount', 15, 2);
            $table->enum('frequency', ['weekly', 'monthly', 'quarterly', 'annually']);
            $table->date('next_due_date')->nullable();
            $table->foreignUuid('workflow_id')->nullable()->constrained('approval_workflows')->onDelete('set null');
            $table->boolean('is_active')->default(true);
            $table->foreignUuid('created_by_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('recurring_expense_template_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('template_id')->constrained('recurring_expense_templates')->onDelete('cascade');
            $table->foreignUuid('account_id')->nullable()->constrained('chart_of_accounts')->onDelete('set null');
            $table->text('description');
            $table->decimal('quantity', 10, 2)->default(1);
            $table->decimal('unit_price', 15, 2);
            $table->decimal('amount', 15, 2);
            $table->timestamps();
        });

        // Add foreign key for recurring_template_id in expenses
        Schema::table('expenses', function (Blueprint $table) {
            $table->foreign('recurring_template_id')
                ->references('id')
                ->on('recurring_expense_templates')
                ->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropForeign(['recurring_template_id']);
        });

        Schema::dropIfExists('recurring_expense_template_lines');
        Schema::dropIfExists('recurring_expense_templates');
    }
};
