import { apiClient } from '@/shared/api'

export type ListingEditRequestStatus = 'open' | 'done' | 'declined'

export interface ListingEditRequest {
  _id: string
  apartmentId: string
  apartmentTitle: string
  landlordId: string
  note: string
  status: ListingEditRequestStatus
  resolvedBy: string | null
  staffNote: string | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ListingEditRequestPage {
  items: ListingEditRequest[]
  total: number
  page: number
  limit: number
}

export interface ResolveListingEditRequestInput {
  resolution: Exclude<ListingEditRequestStatus, 'open'>
  staffNote?: string | undefined
}

const base = '/listing-edit-requests'

export function createListingEditRequest(input: {
  apartmentId: string
  note: string
}): Promise<ListingEditRequest> {
  return apiClient.post<ListingEditRequest>(base, input)
}

export function listMyListingEditRequests(
  apartmentId?: string
): Promise<ListingEditRequest[]> {
  const query = apartmentId
    ? `?apartmentId=${encodeURIComponent(apartmentId)}`
    : ''
  return apiClient.get<ListingEditRequest[]>(`${base}/my${query}`)
}

export function listListingEditRequestQueue(filter: {
  status: ListingEditRequestStatus
  page: number
  limit: number
}): Promise<ListingEditRequestPage> {
  const params = new URLSearchParams({
    status: filter.status,
    page: String(filter.page),
    limit: String(filter.limit),
  })
  return apiClient.get<ListingEditRequestPage>(`${base}/queue?${params}`)
}

export function resolveListingEditRequest(
  id: string,
  input: ResolveListingEditRequestInput
): Promise<ListingEditRequest> {
  return apiClient.patch<ListingEditRequest>(
    `${base}/${encodeURIComponent(id)}/resolve`,
    input
  )
}
