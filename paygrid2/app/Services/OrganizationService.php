<?php

namespace App\Services;

use App\Models\ApprovalWorkflow;
use App\Models\ApprovalWorkflowLevel;
use App\Models\ChartOfAccount;
use App\Models\FiscalPeriod;
use App\Models\Organization;
use Database\Seeders\ChartOfAccountsSeeder;
use Illuminate\Support\Facades\DB;

class OrganizationService
{
    /**
     * Initialize a new organization with default data
     */
    public function initializeOrganization(Organization $organization): void
    {
        DB::transaction(function () use ($organization) {
            $this->createDefaultChartOfAccounts($organization);
            $this->createDefaultWorkflow($organization);
            $this->createInitialFiscalPeriod($organization);
        });
    }

    /**
     * Create default chart of accounts for organization
     */
    protected function createDefaultChartOfAccounts(Organization $organization): void
    {
        $accounts = ChartOfAccountsSeeder::getDefaultAccounts();

        foreach ($accounts as $account) {
            ChartOfAccount::create([
                'organization_id' => $organization->id,
                'account_code' => $account['code'],
                'account_name' => $account['name'],
                'account_type' => $account['type'],
                'account_subtype' => $account['subtype'],
                'normal_balance' => $account['balance'],
                'is_system_account' => $account['system'],
                'is_active' => true,
            ]);
        }
    }

    /**
     * Create a default approval workflow
     */
    protected function createDefaultWorkflow(Organization $organization): void
    {
        $workflow = ApprovalWorkflow::create([
            'organization_id' => $organization->id,
            'name' => 'Default Approval Workflow',
            'description' => 'Standard approval workflow based on expense amount',
            'is_default' => true,
            'is_active' => true,
        ]);

        // Level 1: Direct supervisor for small amounts
        ApprovalWorkflowLevel::create([
            'workflow_id' => $workflow->id,
            'level_order' => 1,
            'name' => 'Department Approval',
            'approver_type' => 'department_head',
            'min_amount' => 0,
            'max_amount' => 100000, // Up to 100,000 NGN
            'is_required' => true,
            'can_skip_if_same_as_previous' => true,
        ]);

        // Level 2: Finance approval for medium amounts
        ApprovalWorkflowLevel::create([
            'workflow_id' => $workflow->id,
            'level_order' => 2,
            'name' => 'Finance Approval',
            'approver_type' => 'role',
            'approver_role' => 'accountant',
            'min_amount' => 50000, // Over 50,000 NGN
            'is_required' => true,
        ]);

        // Level 3: Admin approval for large amounts
        ApprovalWorkflowLevel::create([
            'workflow_id' => $workflow->id,
            'level_order' => 3,
            'name' => 'Admin Approval',
            'approver_type' => 'role',
            'approver_role' => 'admin',
            'min_amount' => 500000, // Over 500,000 NGN
            'is_required' => true,
        ]);
    }

    /**
     * Create initial fiscal periods
     */
    protected function createInitialFiscalPeriod(Organization $organization): void
    {
        $today = now();

        // Create monthly period for current month
        FiscalPeriod::create([
            'organization_id' => $organization->id,
            'name' => $today->format('F Y'),
            'period_type' => 'month',
            'start_date' => $today->copy()->startOfMonth()->toDateString(),
            'end_date' => $today->copy()->endOfMonth()->toDateString(),
            'status' => 'open',
        ]);

        // Create annual period for current year
        FiscalPeriod::create([
            'organization_id' => $organization->id,
            'name' => 'FY ' . $today->format('Y'),
            'period_type' => 'year',
            'start_date' => $today->copy()->startOfYear()->toDateString(),
            'end_date' => $today->copy()->endOfYear()->toDateString(),
            'status' => 'open',
        ]);
    }
}
