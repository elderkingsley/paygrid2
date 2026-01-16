<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('budgets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('fiscal_period_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('department_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignUuid('account_id')->constrained('chart_of_accounts')->onDelete('cascade');
            $table->decimal('budgeted_amount', 15, 2);
            $table->decimal('actual_amount', 15, 2)->default(0);
            $table->decimal('variance', 15, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['organization_id', 'fiscal_period_id', 'department_id', 'account_id'], 'budget_unique');
        });

        Schema::create('budget_alerts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('budget_id')->constrained()->onDelete('cascade');
            $table->integer('threshold_percentage')->comment('e.g., 80, 100');
            $table->enum('alert_type', ['warning', 'exceeded']);
            $table->timestamp('triggered_at');
            $table->foreignUuid('acknowledged_by_id')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('acknowledged_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('budget_alerts');
        Schema::dropIfExists('budgets');
    }
};
