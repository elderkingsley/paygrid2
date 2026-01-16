<?php

namespace App\Http\Controllers\Api;

use App\Models\BankAccount;
use App\Models\Disbursement;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WebhookController extends BaseController
{
    public function handlePaystack(Request $request): JsonResponse
    {
        // Verify webhook signature
        $signature = $request->header('x-paystack-signature');
        $payload = $request->getContent();

        if (!$this->verifyPaystackSignature($payload, $signature)) {
            Log::warning('Invalid Paystack webhook signature');
            return response()->json(['status' => 'error'], 401);
        }

        $event = $request->input('event');
        $data = $request->input('data');

        Log::info('Paystack webhook received', ['event' => $event, 'data' => $data]);

        return match ($event) {
            'charge.success' => $this->handleChargeSuccess($data),
            'transfer.success' => $this->handleTransferSuccess($data),
            'transfer.failed' => $this->handleTransferFailed($data),
            'transfer.reversed' => $this->handleTransferReversed($data),
            'dedicatedaccount.assign.success' => $this->handleDVAAssigned($data),
            default => response()->json(['status' => 'ok']),
        };
    }

    protected function verifyPaystackSignature(string $payload, ?string $signature): bool
    {
        if (!$signature) {
            return false;
        }

        $secretKey = config('paystack.secretKey');
        $computedSignature = hash_hmac('sha512', $payload, $secretKey);

        return hash_equals($computedSignature, $signature);
    }

    protected function handleChargeSuccess(array $data): JsonResponse
    {
        // Handle incoming payment/deposit to DVA
        $reference = $data['reference'] ?? null;
        $amount = ($data['amount'] ?? 0) / 100; // Paystack sends in kobo

        // Find bank account by DVA
        $accountNumber = $data['authorization']['receiver_bank_account_number'] ?? null;
        $bankAccount = BankAccount::where('account_number', $accountNumber)->first();

        if ($bankAccount) {
            $bankAccount->credit(
                $amount,
                $reference,
                'Deposit via Paystack',
                $reference,
                'deposit'
            );
        }

        return response()->json(['status' => 'ok']);
    }

    protected function handleTransferSuccess(array $data): JsonResponse
    {
        $reference = $data['reference'] ?? null;
        $transferCode = $data['transfer_code'] ?? null;

        $disbursement = Disbursement::where('paystack_reference', $reference)->first();

        if ($disbursement) {
            $disbursement->markAsSuccess($transferCode, $reference);

            // Update expense status
            $disbursement->expense->update([
                'status' => 'paid',
                'paid_at' => now(),
            ]);

            // Debit bank account
            $disbursement->bankAccount->debit(
                $disbursement->amount,
                $reference,
                'Expense disbursement',
                $reference,
                'disbursement',
                $disbursement->id
            );
        }

        return response()->json(['status' => 'ok']);
    }

    protected function handleTransferFailed(array $data): JsonResponse
    {
        $reference = $data['reference'] ?? null;
        $reason = $data['reason'] ?? 'Transfer failed';

        $disbursement = Disbursement::where('paystack_reference', $reference)->first();

        if ($disbursement) {
            $disbursement->markAsFailed($reason);

            // Update expense status
            $disbursement->expense->update([
                'status' => 'failed',
            ]);
        }

        return response()->json(['status' => 'ok']);
    }

    protected function handleTransferReversed(array $data): JsonResponse
    {
        $reference = $data['reference'] ?? null;

        $disbursement = Disbursement::where('paystack_reference', $reference)->first();

        if ($disbursement) {
            $disbursement->update(['status' => 'reversed']);

            // Credit back to bank account
            $disbursement->bankAccount->credit(
                $disbursement->amount,
                $reference . '-reversal',
                'Transfer reversal',
                $reference,
                'reversal',
                $disbursement->id
            );
        }

        return response()->json(['status' => 'ok']);
    }

    protected function handleDVAAssigned(array $data): JsonResponse
    {
        // Handle DVA assignment
        Log::info('DVA assigned', $data);

        return response()->json(['status' => 'ok']);
    }
}
