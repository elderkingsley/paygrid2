<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class BaseController extends Controller
{
    use ApiResponse;

    protected function getOrganizationId(): ?string
    {
        return auth()->user()?->organization_id;
    }

    protected function getAuthUser()
    {
        return auth()->user();
    }

    protected function filterByOrganization($query)
    {
        return $query->where('organization_id', $this->getOrganizationId());
    }

    protected function applyFilters($query, Request $request, array $filterableFields = [])
    {
        foreach ($filterableFields as $field) {
            if ($request->has($field) && $request->get($field) !== null) {
                $query->where($field, $request->get($field));
            }
        }

        return $query;
    }

    protected function applySearch($query, Request $request, array $searchableFields = [])
    {
        if ($request->has('search') && !empty($searchableFields)) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search, $searchableFields) {
                foreach ($searchableFields as $field) {
                    $q->orWhere($field, 'ilike', "%{$search}%");
                }
            });
        }

        return $query;
    }

    protected function applyDateRange($query, Request $request, string $dateField = 'created_at')
    {
        if ($request->has('start_date')) {
            $query->whereDate($dateField, '>=', $request->get('start_date'));
        }

        if ($request->has('end_date')) {
            $query->whereDate($dateField, '<=', $request->get('end_date'));
        }

        return $query;
    }

    protected function applySorting($query, Request $request, string $defaultSort = 'created_at', string $defaultOrder = 'desc')
    {
        $sortBy = $request->get('sort_by', $defaultSort);
        $sortOrder = $request->get('sort_order', $defaultOrder);

        return $query->orderBy($sortBy, $sortOrder);
    }

    protected function getPagination(Request $request, int $default = 15): int
    {
        return min((int) $request->get('per_page', $default), 100);
    }
}
