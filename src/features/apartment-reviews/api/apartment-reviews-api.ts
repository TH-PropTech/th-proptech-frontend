import { apiClient } from '@/shared/api'

export interface ReviewRatings {
  responsiveness: number
  quality: number
  maintenance: number
  commitment: number
}

export interface ApartmentReview {
  id: string
  authorName: string
  ratings: ReviewRatings
  overall: number
  comment: string
  createdAt: string
}

export interface ApartmentReviewList {
  items: ApartmentReview[]
  count: number
  averages: (ReviewRatings & { overall: number }) | null
}

export interface CreateApartmentReviewInput {
  ratings: ReviewRatings
  comment: string
}

export const getApartmentReviews = (
  apartmentId: string
): Promise<ApartmentReviewList> =>
  apiClient.get<ApartmentReviewList>(
    `/apartments/${encodeURIComponent(apartmentId)}/reviews`
  )

export const getContractReview = (
  contractId: string
): Promise<ApartmentReview | null> =>
  apiClient.get<ApartmentReview | null>(
    `/contracts/${encodeURIComponent(contractId)}/review`
  )

export const createContractReview = (
  contractId: string,
  input: CreateApartmentReviewInput
): Promise<ApartmentReview> =>
  apiClient.post<ApartmentReview>(
    `/contracts/${encodeURIComponent(contractId)}/review`,
    input
  )
