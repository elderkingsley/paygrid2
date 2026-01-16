<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class ChartOfAccountsSeeder extends Seeder
{
    /**
     * Default Chart of Accounts template following Nigerian GAAP/IFRS.
     * These will be created for each new organization.
     */
    public static function getDefaultAccounts(): array
    {
        return [
            // Assets (1000-1999)
            ['code' => '1000', 'name' => 'Cash and Bank', 'type' => 'asset', 'subtype' => 'current_asset', 'balance' => 'debit', 'system' => true],
            ['code' => '1001', 'name' => 'Petty Cash', 'type' => 'asset', 'subtype' => 'current_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1010', 'name' => 'Bank Account - Main', 'type' => 'asset', 'subtype' => 'current_asset', 'balance' => 'debit', 'system' => true],
            ['code' => '1100', 'name' => 'Accounts Receivable', 'type' => 'asset', 'subtype' => 'current_asset', 'balance' => 'debit', 'system' => true],
            ['code' => '1200', 'name' => 'Prepaid Expenses', 'type' => 'asset', 'subtype' => 'current_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1300', 'name' => 'Inventory', 'type' => 'asset', 'subtype' => 'current_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1500', 'name' => 'Fixed Assets', 'type' => 'asset', 'subtype' => 'fixed_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1510', 'name' => 'Furniture and Equipment', 'type' => 'asset', 'subtype' => 'fixed_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1520', 'name' => 'Vehicles', 'type' => 'asset', 'subtype' => 'fixed_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1530', 'name' => 'Computer Equipment', 'type' => 'asset', 'subtype' => 'fixed_asset', 'balance' => 'debit', 'system' => false],
            ['code' => '1600', 'name' => 'Accumulated Depreciation', 'type' => 'asset', 'subtype' => 'contra_asset', 'balance' => 'credit', 'system' => false],

            // Liabilities (2000-2999)
            ['code' => '2000', 'name' => 'Accounts Payable', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => true],
            ['code' => '2100', 'name' => 'Accrued Expenses', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => false],
            ['code' => '2110', 'name' => 'Salaries Payable', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => false],
            ['code' => '2200', 'name' => 'VAT Payable', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => false],
            ['code' => '2210', 'name' => 'WHT Payable', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => false],
            ['code' => '2220', 'name' => 'PAYE Payable', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => false],
            ['code' => '2230', 'name' => 'Pension Payable', 'type' => 'liability', 'subtype' => 'current_liability', 'balance' => 'credit', 'system' => false],
            ['code' => '2500', 'name' => 'Long-term Loans', 'type' => 'liability', 'subtype' => 'long_term_liability', 'balance' => 'credit', 'system' => false],

            // Equity (3000-3999)
            ['code' => '3000', 'name' => 'Share Capital', 'type' => 'equity', 'subtype' => 'capital', 'balance' => 'credit', 'system' => true],
            ['code' => '3100', 'name' => 'Retained Earnings', 'type' => 'equity', 'subtype' => 'retained_earnings', 'balance' => 'credit', 'system' => true],
            ['code' => '3200', 'name' => 'Current Year Earnings', 'type' => 'equity', 'subtype' => 'current_earnings', 'balance' => 'credit', 'system' => true],

            // Revenue (4000-4999)
            ['code' => '4000', 'name' => 'Sales Revenue', 'type' => 'revenue', 'subtype' => 'operating_revenue', 'balance' => 'credit', 'system' => false],
            ['code' => '4100', 'name' => 'Service Revenue', 'type' => 'revenue', 'subtype' => 'operating_revenue', 'balance' => 'credit', 'system' => false],
            ['code' => '4200', 'name' => 'Interest Income', 'type' => 'revenue', 'subtype' => 'other_income', 'balance' => 'credit', 'system' => false],
            ['code' => '4300', 'name' => 'Other Income', 'type' => 'revenue', 'subtype' => 'other_income', 'balance' => 'credit', 'system' => false],

            // Expenses (5000-5999)
            ['code' => '5000', 'name' => 'Cost of Goods Sold', 'type' => 'expense', 'subtype' => 'cost_of_sales', 'balance' => 'debit', 'system' => false],
            ['code' => '5100', 'name' => 'Salaries and Wages', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5110', 'name' => 'Staff Benefits', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5120', 'name' => 'Pension Contribution', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5200', 'name' => 'Rent Expense', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5300', 'name' => 'Utilities', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5310', 'name' => 'Electricity', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5320', 'name' => 'Water', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5330', 'name' => 'Internet and Communication', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5400', 'name' => 'Office Supplies', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5500', 'name' => 'Travel and Transportation', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5510', 'name' => 'Local Travel', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5520', 'name' => 'International Travel', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5530', 'name' => 'Vehicle Running Expenses', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5600', 'name' => 'Professional Services', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5610', 'name' => 'Legal Fees', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5620', 'name' => 'Accounting Fees', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5630', 'name' => 'Consulting Fees', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5700', 'name' => 'Marketing and Advertising', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5800', 'name' => 'Depreciation Expense', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5900', 'name' => 'Insurance', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5910', 'name' => 'Bank Charges', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5920', 'name' => 'Repairs and Maintenance', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5930', 'name' => 'Entertainment', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5940', 'name' => 'Training and Development', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5950', 'name' => 'Subscriptions and Memberships', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
            ['code' => '5990', 'name' => 'Miscellaneous Expenses', 'type' => 'expense', 'subtype' => 'operating_expense', 'balance' => 'debit', 'system' => false],
        ];
    }

    public function run(): void
    {
        // This seeder doesn't create accounts in the database directly.
        // Instead, it provides a template that will be used when creating new organizations.
        // The ChartOfAccountsSeeder::getDefaultAccounts() method can be called
        // during organization registration to seed the organization's chart of accounts.
    }
}
