'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { ApiClientError } from '@/shared/api/api-client'
import {
  createListingEditRequest,
  listListingEditRequestQueue,
  listMyListingEditRequests,
  resolveListingEditRequest,
  type ListingEditRequest,
  type ListingEditRequestPage,
  type ListingEditRequestStatus,
  type ResolveListingEditRequestInput,
} from '../api/listing-edit-requests-api'

export const listingEditRequestKeys = {
  all: ['listing-edit-requests'] as const,
  mine: (apartmentId?: string) =>
    ['listing-edit-requests', 'my', apartmentId ?? null] as const,
  queue: (status: ListingEditRequestStatus, page: number) =>
    ['listing-edit-requests', 'queue', status, page] as const,
}

export function useMyListingEditRequests(
  apartmentId: string,
  enabled: boolean
): UseQueryResult<ListingEditRequest[], Error> {
  return useQuery({
    queryKey: listingEditRequestKeys.mine(apartmentId),
    queryFn: () => listMyListingEditRequests(apartmentId),
    enabled,
  })
}

export function useCreateListingEditRequest(): UseMutationResult<
  ListingEditRequest,
  Error,
  { apartmentId: string; note: string }
> {
  const client = useQueryClient()
  return useMutation({
    mutationFn: input => createListingEditRequest(input),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: listingEditRequestKeys.all }),
  })
}

export function useListingEditRequestQueue(
  status: ListingEditRequestStatus,
  page: number,
  limit: number
): UseQueryResult<ListingEditRequestPage, Error> {
  return useQuery({
    queryKey: listingEditRequestKeys.queue(status, page),
    queryFn: () => listListingEditRequestQueue({ status, page, limit }),
  })
}

export function useResolveListingEditRequest(): UseMutationResult<
  ListingEditRequest,
  Error,
  { id: string } & ResolveListingEditRequestInput
> {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }) => resolveListingEditRequest(id, input),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: listingEditRequestKeys.all }),
  })
}

/** Chuyển lỗi API thành thông báo tiếng Việt. */
export function listingEditRequestErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    const key = error.body?.message ?? error.message
    if (key.includes('LISTING_EDIT_REQUEST_OPEN_EXISTS')) {
      return 'Tin này đã có yêu cầu chỉnh sửa đang chờ nhân viên xử lý.'
    }
    if (key.includes('LISTING_NOT_EDIT_REQUESTABLE')) {
      return 'Chỉ tin đang hiển thị mới gửi được yêu cầu chỉnh sửa.'
    }
    if (key.includes('APARTMENT_ACCESS_DENIED')) {
      return 'Bạn không có quyền gửi yêu cầu cho tin này.'
    }
    if (key.includes('LISTING_EDIT_REQUEST_ALREADY_RESOLVED')) {
      return 'Yêu cầu đã được xử lý trước đó.'
    }
  }
  return 'Không thể xử lý yêu cầu chỉnh sửa. Vui lòng thử lại.'
}
