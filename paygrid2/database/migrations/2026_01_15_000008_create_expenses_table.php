<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->string('expense_number')->unique();
            $table->string('title');
            $table->text('description')->nullable();
            $table->foreignUuid('requester_id')->constrained('users')->onDelete('cascade');
            $table->foreignUuid('department_id')->nullable()->constrained()->onDelete('set null');
            $table->decimal('total_amount', 15, 2)->default(0);
            $table->string('currency', 3)->default('NGN');

            $table->enum('status', [
                'draft',
                'pending_approval',
                'approved',
                'rejected',
                'pending_disbursement',
                'processing',
                'paid',
                'failed',
                'cancelled'
            ])->default('draft');

            // Beneficiary
            $table->enum('beneficiary_type', ['employee', 'vendor'])->nullable();
            $table->uuid('beneficiary_id')->nullable();
            $table->string('bank_account_number')->nullable();
            $table->string('bank_account_name')->nullable();
            $table->string('bank_code')->nullable();
            $table->string('bank_name')->nullable();

            $table->enum('payment_method', ['bank_transfer', 'cash', 'cheque'])->default('bank_transfer');
            $table->date('due_date')->nullable();

            // Timestamps for status changes
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('paid_at')->nullable();

            // Rejection tracking
            $table->text('rejection_reason')->nullable();
            $table->foreignUuid('rejected_by_id')->nullable()->constrained('users')->onDelete('set null');

            // Approval workflow tracking
            $table->foreignUuid('workflow_id')->nullable()->constrained('approval_workflows')->onDelete('set null');
            $table->integer('current_approval_level')->nullable();

            // Recurring expense reference
            $table->foreignUuid('recurring_template_id')->nullable();

            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();

            // Indexes
            $table->index(['organization_id', 'status']);
            $table->index(['organization_id', 'requester_id']);
            $table->index(['organization_id', 'department_id']);
        });

        Schema::create('expense_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('expense_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('account_id')->nullable()->constrained('chart_of_accounts')->onDelete('set null');
            $table->text('description');
            $table->decimal('quantity', 10, 2)->default(1);
            $table->decimal('unit_price', 15, 2);
            $table->decimal('amount', 15, 2);
            $table->decimal('tax_rate', 5, 2)->nullable();
            $table->decimal('tax_amount', 15, 2)->nullable();
            $table->timestamps();
        });

        Schema::create('expense_attachments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('expense_id')->constrained()->onDelete('cascade');
            $table->string('file_name');
            $table->string('file_path');
            $table->string('file_type')->nullable();
            $table->unsignedBigInteger('file_size')->nullable();
            $table->foreignUuid('uploaded_by_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expense_attachments');
        Schema::dropIfExists('expense_lines');
        Schema::dropIfExists('expenses');
    }
};
