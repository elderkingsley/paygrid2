<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bank_accounts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->enum('account_type', ['main', 'departmental'])->default('main');
            $table->foreignUuid('department_id')->nullable()->constrained()->onDelete('set null');
            $table->string('paystack_dva_id')->nullable();
            $table->string('account_number');
            $table->string('account_name');
            $table->string('bank_name');
            $table->string('bank_code');
            $table->decimal('balance', 15, 2)->default(0);
            $table->boolean('is_primary')->default(false);
            $table->enum('status', ['active', 'inactive', 'suspended'])->default('active');
            $table->timestamps();

            $table->unique(['organization_id', 'account_number']);
        });

        Schema::create('disbursements', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('expense_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('bank_account_id')->constrained()->onDelete('cascade');
            $table->decimal('amount', 15, 2);
            $table->string('recipient_account_number');
            $table->string('recipient_account_name');
            $table->string('recipient_bank_code');
            $table->string('recipient_bank_name');
            $table->string('paystack_transfer_code')->nullable();
            $table->string('paystack_reference')->nullable()->unique();
            $table->enum('status', ['pending', 'processing', 'success', 'failed', 'reversed'])->default('pending');
            $table->text('failure_reason')->nullable();
            $table->foreignUuid('processed_by_id')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->index(['organization_id', 'status']);
        });

        Schema::create('bank_transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->foreignUuid('bank_account_id')->constrained()->onDelete('cascade');
            $table->enum('transaction_type', ['credit', 'debit']);
            $table->decimal('amount', 15, 2);
            $table->decimal('balance_before', 15, 2);
            $table->decimal('balance_after', 15, 2);
            $table->string('reference')->nullable();
            $table->text('description')->nullable();
            $table->string('paystack_reference')->nullable();
            $table->enum('source_type', ['deposit', 'disbursement', 'fee', 'reversal', 'adjustment']);
            $table->uuid('source_id')->nullable();
            $table->timestamp('transaction_date');
            $table->timestamps();

            $table->index(['organization_id', 'bank_account_id', 'transaction_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bank_transactions');
        Schema::dropIfExists('disbursements');
        Schema::dropIfExists('bank_accounts');
    }
};
