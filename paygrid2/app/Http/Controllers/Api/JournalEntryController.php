<?php

namespace App\Http\Controllers\Api;

use App\Models\JournalEntry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JournalEntryController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = JournalEntry::where('organization_id', $this->getOrganizationId())
            ->with('fiscalPeriod:id,name');

        $this->applyFilters($query, $request, ['status', 'source_type', 'fiscal_period_id']);
        $this->applySearch($query, $request, ['entry_number', 'description']);
        $this->applySorting($query, $request, 'entry_date', 'desc');

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function store(Request $request): JsonResponse
    {
        // TODO: Implement manual journal entry creation
        return $this->success(null, 'Manual journal entry creation coming soon');
    }

    public function show(JournalEntry $journalEntry): JsonResponse
    {
        if ($journalEntry->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($journalEntry->load(['lines.account', 'fiscalPeriod', 'postedBy']));
    }

    public function update(Request $request, JournalEntry $journalEntry): JsonResponse
    {
        return $this->error('Journal entries cannot be updated', 400);
    }

    public function destroy(JournalEntry $journalEntry): JsonResponse
    {
        return $this->error('Journal entries cannot be deleted', 400);
    }

    public function post(JournalEntry $journalEntry): JsonResponse
    {
        if ($journalEntry->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!$journalEntry->canBePosted()) {
            return $this->error('This journal entry cannot be posted', 400);
        }

        $journalEntry->update([
            'status' => 'posted',
            'posted_by_id' => $this->getAuthUser()->id,
            'posted_at' => now(),
        ]);

        return $this->success($journalEntry->fresh(), 'Journal entry posted successfully');
    }

    public function reverse(JournalEntry $journalEntry): JsonResponse
    {
        if ($journalEntry->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        // TODO: Implement journal entry reversal
        return $this->success(null, 'Journal entry reversal coming soon');
    }
}
