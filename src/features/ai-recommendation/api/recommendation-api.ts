import { apiClient } from '@/shared/api'
import type {
  PersonalRecommendations,
  RecommendationLocation,
} from '../model/types'

export const recommendationApi = {
  /** Gợi ý theo nhu cầu thuê đã lưu của người dùng đăng nhập. */
  getMyRecommendations: async (
    limit: number
  ): Promise<PersonalRecommendations> => {
    return apiClient.get<PersonalRecommendations>(
      `/recommendations/me?limit=${limit}`
    )
  },

  getLocations: async (): Promise<RecommendationLocation[]> => {
    return apiClient.get<RecommendationLocation[]>('/recommendations/locations')
  },
}
