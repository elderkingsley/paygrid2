<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // Create permissions
        $permissions = [
            // Organization
            'organization.view',
            'organization.update',

            // Users
            'users.view',
            'users.create',
            'users.update',
            'users.delete',

            // Departments
            'departments.view',
            'departments.create',
            'departments.update',
            'departments.delete',

            // Vendors
            'vendors.view',
            'vendors.create',
            'vendors.update',
            'vendors.delete',

            // Expenses
            'expenses.view',
            'expenses.view_all',
            'expenses.create',
            'expenses.update',
            'expenses.delete',
            'expenses.submit',
            'expenses.recall',

            // Approvals
            'approvals.view',
            'approvals.approve',
            'approvals.reject',

            // Workflows
            'workflows.view',
            'workflows.create',
            'workflows.update',
            'workflows.delete',

            // Disbursements
            'disbursements.view',
            'disbursements.process',

            // Banking
            'banking.view',
            'banking.manage',

            // Accounting
            'accounting.view',
            'accounting.manage',
            'accounting.journal_entries',
            'accounting.close_period',

            // Budgets
            'budgets.view',
            'budgets.create',
            'budgets.update',
            'budgets.delete',

            // Reports
            'reports.view',
            'reports.export',

            // Recurring Templates
            'recurring.view',
            'recurring.create',
            'recurring.update',
            'recurring.delete',
            'recurring.generate',

            // Audit
            'audit.view',

            // Settings
            'settings.view',
            'settings.update',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission]);
        }

        // Create roles with permissions

        // Owner - Full access
        $ownerRole = Role::firstOrCreate(['name' => 'owner']);
        $ownerRole->givePermissionTo(Permission::all());

        // Admin - Almost full access
        $adminRole = Role::firstOrCreate(['name' => 'admin']);
        $adminRole->givePermissionTo([
            'organization.view',
            'organization.update',
            'users.view',
            'users.create',
            'users.update',
            'users.delete',
            'departments.view',
            'departments.create',
            'departments.update',
            'departments.delete',
            'vendors.view',
            'vendors.create',
            'vendors.update',
            'vendors.delete',
            'expenses.view',
            'expenses.view_all',
            'expenses.create',
            'expenses.update',
            'expenses.delete',
            'expenses.submit',
            'expenses.recall',
            'approvals.view',
            'approvals.approve',
            'approvals.reject',
            'workflows.view',
            'workflows.create',
            'workflows.update',
            'workflows.delete',
            'disbursements.view',
            'disbursements.process',
            'banking.view',
            'banking.manage',
            'accounting.view',
            'accounting.manage',
            'accounting.journal_entries',
            'budgets.view',
            'budgets.create',
            'budgets.update',
            'budgets.delete',
            'reports.view',
            'reports.export',
            'recurring.view',
            'recurring.create',
            'recurring.update',
            'recurring.delete',
            'recurring.generate',
            'audit.view',
            'settings.view',
            'settings.update',
        ]);

        // Approver - Can approve expenses
        $approverRole = Role::firstOrCreate(['name' => 'approver']);
        $approverRole->givePermissionTo([
            'expenses.view',
            'expenses.view_all',
            'expenses.create',
            'expenses.update',
            'expenses.submit',
            'expenses.recall',
            'approvals.view',
            'approvals.approve',
            'approvals.reject',
            'vendors.view',
            'departments.view',
            'reports.view',
        ]);

        // Disburser - Can process payments
        $disburserRole = Role::firstOrCreate(['name' => 'disburser']);
        $disburserRole->givePermissionTo([
            'expenses.view',
            'expenses.view_all',
            'disbursements.view',
            'disbursements.process',
            'banking.view',
            'vendors.view',
            'departments.view',
            'reports.view',
        ]);

        // Accountant - Accounting access
        $accountantRole = Role::firstOrCreate(['name' => 'accountant']);
        $accountantRole->givePermissionTo([
            'expenses.view',
            'expenses.view_all',
            'accounting.view',
            'accounting.manage',
            'accounting.journal_entries',
            'budgets.view',
            'budgets.create',
            'budgets.update',
            'reports.view',
            'reports.export',
            'vendors.view',
            'departments.view',
        ]);

        // Requester - Basic user who can create expenses
        $requesterRole = Role::firstOrCreate(['name' => 'requester']);
        $requesterRole->givePermissionTo([
            'expenses.view',
            'expenses.create',
            'expenses.update',
            'expenses.delete',
            'expenses.submit',
            'expenses.recall',
            'vendors.view',
            'departments.view',
            'recurring.view',
            'recurring.generate',
        ]);

        // Viewer - Read-only access
        $viewerRole = Role::firstOrCreate(['name' => 'viewer']);
        $viewerRole->givePermissionTo([
            'expenses.view',
            'vendors.view',
            'departments.view',
            'reports.view',
        ]);
    }
}
