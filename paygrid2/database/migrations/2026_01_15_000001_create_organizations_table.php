<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone')->nullable();
            $table->text('address')->nullable();
            $table->string('city')->nullable();
            $table->string('state')->nullable();
            $table->string('country')->default('Nigeria');
            $table->string('tax_id')->nullable();
            $table->string('rc_number')->nullable()->comment('Registration number');
            $table->string('logo_path')->nullable();

            // Paystack Integration
            $table->string('paystack_customer_code')->nullable();
            $table->string('paystack_dva_account_number')->nullable();
            $table->string('paystack_dva_bank_name')->nullable();
            $table->string('paystack_dva_account_name')->nullable();
            $table->string('paystack_dva_id')->nullable();

            $table->enum('status', ['active', 'suspended', 'inactive'])->default('active');
            $table->json('settings')->nullable()->comment('Organization-specific settings');

            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('organizations');
    }
};
