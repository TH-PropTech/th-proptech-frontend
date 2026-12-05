import type { ReviewRatings } from '../api/apartment-reviews-api'

export const RATING_LABELS: Record<keyof ReviewRatings, string> = {
  responsiveness: 'Mức độ phản hồi',
  quality: 'Chất lượng căn hộ',
  maintenance: 'Hỗ trợ bảo trì',
  commitment: 'Thực hiện cam kết',
}

export const RATING_KEYS = Object.keys(RATING_LABELS) as Array<
  keyof ReviewRatings
>

export const REVIEW_COMMENT_MIN = 10
export const REVIEW_COMMENT_MAX = 1000

export const formatScore = (value: number): string => value.toFixed(1)
