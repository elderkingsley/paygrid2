import { apiSlice } from './apiSlice';
import type { ApiResponse, Organization } from '@/types';

export interface UpdateOrganizationRequest {
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  tax_id?: string;
  rc_number?: string;
}

export interface AuditLog {
  id: string;
  organization_id: string;
  user_id: string;
  user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  auditable_type: string;
  auditable_id: string;
  action: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface PaginatedAuditLogs {
  data: AuditLog[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const organizationApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getOrganization: builder.query<ApiResponse<Organization>, void>({
      query: () => '/organization',
      providesTags: ['Organization'],
    }),

    updateOrganization: builder.mutation<ApiResponse<Organization>, UpdateOrganizationRequest>({
      query: (data) => ({
        url: '/organization',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Organization'],
    }),

    getAuditLogs: builder.query<
      ApiResponse<PaginatedAuditLogs>,
      { page?: number; per_page?: number; auditable_type?: string; action?: string }
    >({
      query: (params) => ({
        url: '/organization/audit-logs',
        params,
      }),
    }),
  }),
});

export const {
  useGetOrganizationQuery,
  useUpdateOrganizationMutation,
  useGetAuditLogsQuery,
} = organizationApi;
