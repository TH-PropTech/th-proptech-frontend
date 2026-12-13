'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { recommendationApi } from '../api/recommendation-api'
import type { PersonalRecommendations } from './types'

export const MY_RECOMMENDATIONS_KEY = ['recommendations', 'me'] as const

interface UseMyRecommendationsOptions {
  /** Chỉ gọi API khi người dùng đã đăng nhập. */
  enabled: boolean
  limit?: number
}

interface UseMyRecommendationsResult {
  /** `null` khi chưa đăng nhập, đang tải hoặc lỗi: nơi dùng hiển thị như chưa có gợi ý. */
  recommendations: PersonalRecommendations | null
  isLoading: boolean
}

/** Gợi ý căn hộ theo nhu cầu thuê đã lưu; lỗi được bỏ qua im lặng. */
export function useMyRecommendations({
  enabled,
  limit = 6,
}: UseMyRecommendationsOptions): UseMyRecommendationsResult {
  const query = useQuery({
    queryKey: [...MY_RECOMMENDATIONS_KEY, limit],
    queryFn: () => recommendationApi.getMyRecommendations(limit),
    enabled,
    retry: false,
    staleTime: 60_000,
  })

  return {
    recommendations: enabled && query.isSuccess ? query.data : null,
    isLoading: enabled && query.isPending,
  }
}

/** Số căn hộ tối đa được gắn badge "Phù hợp với bạn" trong danh sách. */
const MATCH_BADGE_LIMIT = 12

/** Tập id căn hộ nằm trong gợi ý; rỗng khi chưa đăng nhập, chưa lưu nhu cầu hoặc lỗi. */
export function useMatchedApartmentIds(enabled: boolean): ReadonlySet<string> {
  const { recommendations } = useMyRecommendations({
    enabled,
    limit: MATCH_BADGE_LIMIT,
  })
  return useMemo(
    () => new Set(recommendations?.items.map(item => item.id) ?? []),
    [recommendations]
  )
}
