<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('journal_entries', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('fiscal_period_id')->constrained()->onDelete('cascade');
            $table->string('entry_number')->unique();
            $table->date('entry_date');
            $table->text('description');
            $table->string('reference')->nullable();
            $table->enum('source_type', ['expense', 'adjustment', 'opening', 'closing', 'manual']);
            $table->uuid('source_id')->nullable()->comment('Polymorphic source reference');
            $table->decimal('total_debit', 15, 2)->default(0);
            $table->decimal('total_credit', 15, 2)->default(0);
            $table->enum('status', ['draft', 'posted', 'reversed'])->default('draft');
            $table->foreignUuid('posted_by_id')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('posted_at')->nullable();
            $table->foreignUuid('reversed_by_entry_id')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['organization_id', 'entry_date']);
            $table->index(['organization_id', 'fiscal_period_id']);
        });

        Schema::create('journal_entry_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('journal_entry_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('account_id')->constrained('chart_of_accounts')->onDelete('cascade');
            $table->decimal('debit_amount', 15, 2)->default(0);
            $table->decimal('credit_amount', 15, 2)->default(0);
            $table->text('description')->nullable();
            $table->foreignUuid('department_id')->nullable()->constrained()->onDelete('set null');
            $table->timestamps();
        });

        // Account balances for performance (materialized summary)
        Schema::create('account_balances', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('account_id')->constrained('chart_of_accounts')->onDelete('cascade');
            $table->foreignUuid('fiscal_period_id')->constrained()->onDelete('cascade');
            $table->decimal('opening_debit', 15, 2)->default(0);
            $table->decimal('opening_credit', 15, 2)->default(0);
            $table->decimal('period_debit', 15, 2)->default(0);
            $table->decimal('period_credit', 15, 2)->default(0);
            $table->decimal('closing_debit', 15, 2)->default(0);
            $table->decimal('closing_credit', 15, 2)->default(0);
            $table->timestamps();

            $table->unique(['organization_id', 'account_id', 'fiscal_period_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('account_balances');
        Schema::dropIfExists('journal_entry_lines');
        Schema::dropIfExists('journal_entries');
    }
};
