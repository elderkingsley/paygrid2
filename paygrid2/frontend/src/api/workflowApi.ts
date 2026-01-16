import { apiSlice } from './apiSlice';
import type { ApiResponse, PaginatedResponse, ApprovalWorkflow, ApprovalWorkflowLevel } from '@/types';

export interface CreateWorkflowRequest {
  name: string;
  description?: string;
  is_default?: boolean;
}

export interface UpdateWorkflowRequest extends Partial<CreateWorkflowRequest> {
  is_active?: boolean;
}

export interface CreateWorkflowLevelRequest {
  name: string;
  approver_type: 'user' | 'role' | 'department_head' | 'dynamic';
  approver_id?: string;
  approver_role?: string;
  min_amount?: number;
  max_amount?: number;
  department_id?: string;
  is_required?: boolean;
}

export interface UpdateWorkflowLevelRequest extends Partial<CreateWorkflowLevelRequest> {}

export const workflowApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getWorkflows: builder.query<ApiResponse<PaginatedResponse<ApprovalWorkflow>>, { page?: number; per_page?: number }>(
      {
        query: (params) => ({
          url: '/workflows',
          params,
        }),
        providesTags: ['Workflow'],
      }
    ),

    getWorkflow: builder.query<ApiResponse<ApprovalWorkflow>, string>({
      query: (id) => `/workflows/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Workflow', id }],
    }),

    createWorkflow: builder.mutation<ApiResponse<ApprovalWorkflow>, CreateWorkflowRequest>({
      query: (data) => ({
        url: '/workflows',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Workflow'],
    }),

    updateWorkflow: builder.mutation<ApiResponse<ApprovalWorkflow>, { id: string; data: UpdateWorkflowRequest }>({
      query: ({ id, data }) => ({
        url: `/workflows/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Workflow', id }, 'Workflow'],
    }),

    deleteWorkflow: builder.mutation<ApiResponse<null>, string>({
      query: (id) => ({
        url: `/workflows/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Workflow'],
    }),

    addWorkflowLevel: builder.mutation<
      ApiResponse<ApprovalWorkflowLevel>,
      { workflowId: string; data: CreateWorkflowLevelRequest }
    >({
      query: ({ workflowId, data }) => ({
        url: `/workflows/${workflowId}/levels`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { workflowId }) => [{ type: 'Workflow', id: workflowId }],
    }),

    updateWorkflowLevel: builder.mutation<
      ApiResponse<ApprovalWorkflowLevel>,
      { workflowId: string; levelId: string; data: UpdateWorkflowLevelRequest }
    >({
      query: ({ workflowId, levelId, data }) => ({
        url: `/workflows/${workflowId}/levels/${levelId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { workflowId }) => [{ type: 'Workflow', id: workflowId }],
    }),

    deleteWorkflowLevel: builder.mutation<ApiResponse<null>, { workflowId: string; levelId: string }>({
      query: ({ workflowId, levelId }) => ({
        url: `/workflows/${workflowId}/levels/${levelId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { workflowId }) => [{ type: 'Workflow', id: workflowId }],
    }),
  }),
});

export const {
  useGetWorkflowsQuery,
  useGetWorkflowQuery,
  useCreateWorkflowMutation,
  useUpdateWorkflowMutation,
  useDeleteWorkflowMutation,
  useAddWorkflowLevelMutation,
  useUpdateWorkflowLevelMutation,
  useDeleteWorkflowLevelMutation,
} = workflowApi;
