<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('chart_of_accounts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->onDelete('cascade');
            $table->string('account_code');
            $table->string('account_name');
            $table->enum('account_type', ['asset', 'liability', 'equity', 'revenue', 'expense']);
            $table->string('account_subtype')->nullable()->comment('e.g., current_asset, fixed_asset, etc.');
            $table->uuid('parent_account_id')->nullable();
            $table->enum('normal_balance', ['debit', 'credit']);
            $table->boolean('is_system_account')->default(false)->comment('Protected system accounts');
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['organization_id', 'account_code']);
        });

        // Add self-referential foreign key after table creation
        Schema::table('chart_of_accounts', function (Blueprint $table) {
            $table->foreign('parent_account_id')->references('id')->on('chart_of_accounts')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chart_of_accounts');
    }
};
