<?php

namespace App\Services;

use App\Models\BankAccount;
use App\Models\Disbursement;
use App\Models\Organization;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PaystackService
{
    protected string $baseUrl;
    protected string $secretKey;

    public function __construct()
    {
        $this->baseUrl = config('paystack.paymentUrl', 'https://api.paystack.co');
        $this->secretKey = config('paystack.secretKey');
    }

    protected function request(string $method, string $endpoint, array $data = []): array
    {
        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $this->secretKey,
            'Content-Type' => 'application/json',
        ])->{$method}($this->baseUrl . $endpoint, $data);

        $result = $response->json();

        if (!$response->successful()) {
            Log::error('Paystack API error', [
                'endpoint' => $endpoint,
                'response' => $result,
            ]);
            throw new \Exception($result['message'] ?? 'Paystack API error');
        }

        return $result;
    }

    /**
     * Create a Paystack customer for the organization
     */
    public function createCustomer(Organization $organization): array
    {
        $response = $this->request('post', '/customer', [
            'email' => $organization->email,
            'first_name' => $organization->name,
            'phone' => $organization->phone,
            'metadata' => [
                'organization_id' => $organization->id,
            ],
        ]);

        if ($response['status']) {
            $organization->update([
                'paystack_customer_code' => $response['data']['customer_code'],
            ]);
        }

        return $response['data'];
    }

    /**
     * Create a Dedicated Virtual Account (DVA) for the organization
     */
    public function createDVA(Organization $organization): array
    {
        // First ensure customer exists
        if (!$organization->paystack_customer_code) {
            $this->createCustomer($organization);
            $organization->refresh();
        }

        $response = $this->request('post', '/dedicated_account', [
            'customer' => $organization->paystack_customer_code,
            'preferred_bank' => 'wema-bank', // Wema Bank for DVA
        ]);

        if ($response['status']) {
            $dva = $response['data'];

            // Update organization with DVA details
            $organization->update([
                'paystack_dva_id' => $dva['id'] ?? null,
                'paystack_dva_account_number' => $dva['account_number'],
                'paystack_dva_bank_name' => $dva['bank']['name'] ?? 'Wema Bank',
                'paystack_dva_account_name' => $dva['account_name'],
            ]);

            // Create bank account record
            BankAccount::create([
                'organization_id' => $organization->id,
                'account_type' => 'main',
                'paystack_dva_id' => $dva['id'] ?? null,
                'account_number' => $dva['account_number'],
                'account_name' => $dva['account_name'],
                'bank_name' => $dva['bank']['name'] ?? 'Wema Bank',
                'bank_code' => $dva['bank']['slug'] ?? 'wema-bank',
                'balance' => 0,
                'is_primary' => true,
                'status' => 'active',
            ]);
        }

        return $response['data'];
    }

    /**
     * Get list of banks
     */
    public function getBanks(): array
    {
        $response = $this->request('get', '/bank?country=nigeria');
        return $response['data'];
    }

    /**
     * Verify a bank account
     */
    public function verifyBankAccount(string $accountNumber, string $bankCode): array
    {
        $response = $this->request('get', "/bank/resolve?account_number={$accountNumber}&bank_code={$bankCode}");
        return $response['data'];
    }

    /**
     * Create a transfer recipient
     */
    public function createTransferRecipient(
        string $accountNumber,
        string $accountName,
        string $bankCode,
        string $description = ''
    ): array {
        $response = $this->request('post', '/transferrecipient', [
            'type' => 'nuban',
            'name' => $accountName,
            'account_number' => $accountNumber,
            'bank_code' => $bankCode,
            'currency' => 'NGN',
            'description' => $description,
        ]);

        return $response['data'];
    }

    /**
     * Initiate a transfer/disbursement
     */
    public function initiateTransfer(
        Disbursement $disbursement,
        string $recipientCode
    ): array {
        $reference = 'DIS-' . Str::uuid();

        $response = $this->request('post', '/transfer', [
            'source' => 'balance',
            'amount' => (int) ($disbursement->amount * 100), // Convert to kobo
            'recipient' => $recipientCode,
            'reason' => "Expense payment: {$disbursement->expense->expense_number}",
            'reference' => $reference,
        ]);

        if ($response['status']) {
            $disbursement->update([
                'paystack_reference' => $reference,
                'paystack_transfer_code' => $response['data']['transfer_code'],
                'status' => 'processing',
            ]);
        }

        return $response['data'];
    }

    /**
     * Process a disbursement (full flow)
     */
    public function processDisbursement(Disbursement $disbursement): array
    {
        // Create transfer recipient
        $recipient = $this->createTransferRecipient(
            $disbursement->recipient_account_number,
            $disbursement->recipient_account_name,
            $disbursement->recipient_bank_code,
            "Payment for {$disbursement->expense->expense_number}"
        );

        // Initiate transfer
        return $this->initiateTransfer($disbursement, $recipient['recipient_code']);
    }

    /**
     * Get transfer status
     */
    public function getTransferStatus(string $reference): array
    {
        $response = $this->request('get', "/transfer/verify/{$reference}");
        return $response['data'];
    }

    /**
     * Get account balance from Paystack
     */
    public function getBalance(): array
    {
        $response = $this->request('get', '/balance');
        return $response['data'];
    }

    /**
     * Get list of transfers
     */
    public function getTransfers(int $perPage = 50, int $page = 1): array
    {
        $response = $this->request('get', "/transfer?perPage={$perPage}&page={$page}");
        return $response['data'];
    }

    /**
     * Get DVA transactions
     */
    public function getDVATransactions(string $accountId): array
    {
        $response = $this->request('get', "/dedicated_account/{$accountId}");
        return $response['data'];
    }
}
