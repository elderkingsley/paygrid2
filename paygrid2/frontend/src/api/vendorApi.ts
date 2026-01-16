import { apiSlice } from './apiSlice';
import type { ApiResponse, PaginatedResponse, Vendor } from '@/types';

export interface CreateVendorRequest {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  tax_id?: string;
  contact_person?: string;
  bank_account_number?: string;
  bank_account_name?: string;
  bank_code?: string;
  bank_name?: string;
  payment_terms?: number;
}

export interface UpdateVendorRequest extends Partial<CreateVendorRequest> {
  status?: 'active' | 'inactive';
}

export const vendorApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getVendors: builder.query<ApiResponse<PaginatedResponse<Vendor>>, { page?: number; per_page?: number; search?: string; status?: string }>({
      query: (params) => ({
        url: '/vendors',
        params,
      }),
      providesTags: ['Vendor'],
    }),

    getVendor: builder.query<ApiResponse<Vendor>, string>({
      query: (id) => `/vendors/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Vendor', id }],
    }),

    createVendor: builder.mutation<ApiResponse<Vendor>, CreateVendorRequest>({
      query: (data) => ({
        url: '/vendors',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Vendor'],
    }),

    updateVendor: builder.mutation<ApiResponse<Vendor>, { id: string; data: UpdateVendorRequest }>({
      query: ({ id, data }) => ({
        url: `/vendors/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Vendor', id }, 'Vendor'],
    }),

    deleteVendor: builder.mutation<ApiResponse<null>, string>({
      query: (id) => ({
        url: `/vendors/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Vendor'],
    }),
  }),
});

export const {
  useGetVendorsQuery,
  useGetVendorQuery,
  useCreateVendorMutation,
  useUpdateVendorMutation,
  useDeleteVendorMutation,
} = vendorApi;
