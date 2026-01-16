import { apiSlice } from './apiSlice';
import type { ApiResponse, PaginatedResponse, Department } from '@/types';

export interface CreateDepartmentRequest {
  name: string;
  code?: string;
  description?: string;
  manager_id?: string;
  parent_department_id?: string;
}

export interface UpdateDepartmentRequest extends Partial<CreateDepartmentRequest> {
  status?: 'active' | 'inactive';
}

export const departmentApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDepartments: builder.query<ApiResponse<PaginatedResponse<Department>>, { page?: number; per_page?: number; search?: string }>({
      query: (params) => ({
        url: '/departments',
        params,
      }),
      providesTags: ['Department'],
    }),

    getDepartment: builder.query<ApiResponse<Department>, string>({
      query: (id) => `/departments/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Department', id }],
    }),

    createDepartment: builder.mutation<ApiResponse<Department>, CreateDepartmentRequest>({
      query: (data) => ({
        url: '/departments',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Department'],
    }),

    updateDepartment: builder.mutation<ApiResponse<Department>, { id: string; data: UpdateDepartmentRequest }>({
      query: ({ id, data }) => ({
        url: `/departments/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Department', id }, 'Department'],
    }),

    deleteDepartment: builder.mutation<ApiResponse<null>, string>({
      query: (id) => ({
        url: `/departments/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Department'],
    }),
  }),
});

export const {
  useGetDepartmentsQuery,
  useGetDepartmentQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useDeleteDepartmentMutation,
} = departmentApi;
