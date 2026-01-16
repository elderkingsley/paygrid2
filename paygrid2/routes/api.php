<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrganizationController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\VendorController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\ApprovalController;
use App\Http\Controllers\Api\WorkflowController;
use App\Http\Controllers\Api\DisbursementController;
use App\Http\Controllers\Api\BankingController;
use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\JournalEntryController;
use App\Http\Controllers\Api\FiscalPeriodController;
use App\Http\Controllers\Api\BudgetController;
use App\Http\Controllers\Api\RecurringTemplateController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\WebhookController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// API Version 1
Route::prefix('v1')->group(function () {

    // Public routes (no auth required)
    Route::prefix('auth')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
        Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('reset-password', [AuthController::class, 'resetPassword']);
    });

    // Webhooks (no auth, verified by signature)
    Route::post('webhooks/paystack', [WebhookController::class, 'handlePaystack']);

    // Protected routes
    Route::middleware('auth:sanctum')->group(function () {

        // Auth
        Route::prefix('auth')->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
            Route::put('profile', [AuthController::class, 'updateProfile']);
            Route::post('change-password', [AuthController::class, 'changePassword']);
        });

        // Organization
        Route::get('organization', [OrganizationController::class, 'show']);
        Route::put('organization', [OrganizationController::class, 'update']);

        // Users
        Route::apiResource('users', UserController::class);
        Route::post('users/{user}/roles', [UserController::class, 'assignRoles']);

        // Departments
        Route::apiResource('departments', DepartmentController::class);

        // Vendors
        Route::apiResource('vendors', VendorController::class);

        // Expenses
        Route::apiResource('expenses', ExpenseController::class);
        Route::post('expenses/{expense}/submit', [ExpenseController::class, 'submit']);
        Route::post('expenses/{expense}/recall', [ExpenseController::class, 'recall']);
        Route::get('expenses/{expense}/history', [ExpenseController::class, 'history']);
        Route::post('expenses/{expense}/attachments', [ExpenseController::class, 'uploadAttachment']);
        Route::delete('expenses/{expense}/attachments/{attachment}', [ExpenseController::class, 'deleteAttachment']);

        // Approvals
        Route::prefix('approvals')->group(function () {
            Route::get('pending', [ApprovalController::class, 'pending']);
            Route::get('history', [ApprovalController::class, 'history']);
            Route::post('{approval}/approve', [ApprovalController::class, 'approve']);
            Route::post('{approval}/reject', [ApprovalController::class, 'reject']);
        });

        // Workflows
        Route::apiResource('workflows', WorkflowController::class);
        Route::post('workflows/{workflow}/levels', [WorkflowController::class, 'addLevel']);
        Route::put('workflows/{workflow}/levels/{level}', [WorkflowController::class, 'updateLevel']);
        Route::delete('workflows/{workflow}/levels/{level}', [WorkflowController::class, 'deleteLevel']);

        // Disbursements
        Route::prefix('disbursements')->group(function () {
            Route::get('/', [DisbursementController::class, 'index']);
            Route::get('pending', [DisbursementController::class, 'pending']);
            Route::get('{disbursement}', [DisbursementController::class, 'show']);
            Route::post('{disbursement}/process', [DisbursementController::class, 'process']);
        });

        // Banking
        Route::prefix('banking')->group(function () {
            Route::get('accounts', [BankingController::class, 'accounts']);
            Route::post('dva/create', [BankingController::class, 'createDVA']);
            Route::get('balance', [BankingController::class, 'balance']);
            Route::get('transactions', [BankingController::class, 'transactions']);
            Route::post('verify-account', [BankingController::class, 'verifyAccount']);
        });

        // Chart of Accounts
        Route::apiResource('accounts', AccountController::class);
        Route::get('accounts/{account}/statement', [AccountController::class, 'statement']);

        // Journal Entries
        Route::apiResource('journal-entries', JournalEntryController::class);
        Route::post('journal-entries/{journalEntry}/post', [JournalEntryController::class, 'post']);
        Route::post('journal-entries/{journalEntry}/reverse', [JournalEntryController::class, 'reverse']);

        // Fiscal Periods
        Route::apiResource('fiscal-periods', FiscalPeriodController::class)->except(['destroy']);
        Route::post('fiscal-periods/{fiscalPeriod}/close', [FiscalPeriodController::class, 'close']);

        // Budgets
        Route::apiResource('budgets', BudgetController::class);
        Route::get('budgets-utilization', [BudgetController::class, 'utilization']);

        // Recurring Templates
        Route::apiResource('recurring-templates', RecurringTemplateController::class);
        Route::post('recurring-templates/{template}/generate', [RecurringTemplateController::class, 'generate']);

        // Reports
        Route::prefix('reports')->group(function () {
            Route::get('trial-balance', [ReportController::class, 'trialBalance']);
            Route::get('income-statement', [ReportController::class, 'incomeStatement']);
            Route::get('balance-sheet', [ReportController::class, 'balanceSheet']);
            Route::get('cash-flow', [ReportController::class, 'cashFlow']);
            Route::get('expense-summary', [ReportController::class, 'expenseSummary']);
            Route::get('budget-vs-actual', [ReportController::class, 'budgetVsActual']);
            Route::get('vendor-summary', [ReportController::class, 'vendorSummary']);
            Route::get('department-summary', [ReportController::class, 'departmentSummary']);
            Route::post('export', [ReportController::class, 'export']);
        });

        // Audit Logs
        Route::get('audit-logs', [OrganizationController::class, 'auditLogs']);
    });
});
