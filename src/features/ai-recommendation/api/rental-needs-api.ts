import { apiClient } from '@/shared/api'
import type { RentalNeeds, RentalNeedsInput } from '../model/types'

export const rentalNeedsApi = {
  /** `null` khi người dùng chưa lưu nhu cầu. */
  get: async (): Promise<RentalNeeds | null> => {
    return apiClient.get<RentalNeeds | null>('/users/me/rental-needs')
  },

  /** Ghi đè toàn bộ nhu cầu đã lưu. */
  save: async (input: RentalNeedsInput): Promise<RentalNeeds> => {
    return apiClient.put<RentalNeeds>('/users/me/rental-needs', input)
  },
}
