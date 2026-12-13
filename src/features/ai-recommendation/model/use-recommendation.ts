import { useState, useCallback } from 'react'
import { recommendationApi } from '../api/recommendation-api'
import type {
  SurveyState,
  RecommendationResult,
  RecommendationLocation,
} from './types'

const DEFAULT_SURVEY: SurveyState = {
  age: 25,
  income: 15000000,
  preferred_district: '',
  preferred_city: '',
  rooms: 1,
  has_gym: false,
  has_parking: false,
}

export const useRecommendation = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<RecommendationResult[]>([])
  const [likedIds, setLikedIds] = useState<
    Record<string | number, 'like' | 'dislike'>
  >({})

  const [survey, setSurvey] = useState<SurveyState>(DEFAULT_SURVEY)
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false)
  const [locations, setLocations] = useState<RecommendationLocation[]>([])
  const [locationsLoaded, setLocationsLoaded] = useState<boolean>(false)

  /** Tải Tỉnh/Thành + Phường đang có căn trống; chọn sẵn Tỉnh/Thành nhiều căn nhất. */
  const loadLocations = useCallback(async () => {
    try {
      const data = await recommendationApi.getLocations()
      setLocations(data)
      const first = data[0]
      if (first) {
        setSurvey(prev =>
          prev.preferred_city ? prev : { ...prev, preferred_city: first.city }
        )
      }
    } catch {
      setLocations([])
    } finally {
      setLocationsLoaded(true)
    }
  }, [])

  const updateSurvey = useCallback((fields: Partial<SurveyState>) => {
    setSurvey(prev => ({ ...prev, ...fields }))
  }, [])

  /** Xóa kết quả, giữ nguyên thông tin khảo sát. */
  const clearResults = useCallback(() => {
    setResults([])
    setError(null)
    setLikedIds({})
    setHasSubmitted(false)
  }, [])

  /** Đưa khảo sát về mặc định (giữ Tỉnh/Thành nhiều căn nhất) và xóa kết quả. */
  const resetSurvey = useCallback(() => {
    setSurvey({
      ...DEFAULT_SURVEY,
      preferred_city: locations[0]?.city ?? '',
    })
    clearResults()
  }, [clearResults, locations])

  const submitSurvey = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await recommendationApi.getRecommendations(survey)
      setResults(data)
      setLikedIds({})
      setHasSubmitted(true)
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err)
      setError(
        errMsg || 'Không thể lấy gợi ý AI vào lúc này. Vui lòng thử lại sau.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [survey])

  const handleFeedback = useCallback(
    async (apartmentId: string | number, type: 'like' | 'dislike') => {
      // Optimistic UI update
      setLikedIds(prev => ({ ...prev, [apartmentId]: type }))
      try {
        await recommendationApi.sendFeedback({
          apartment_id: apartmentId,
          age: survey.age,
          income: survey.income,
          preferred_district: survey.preferred_district,
          preferred_city: survey.preferred_city,
          rooms: survey.rooms,
          has_gym: survey.has_gym,
          has_parking: survey.has_parking,
          feedback_type: type,
        })
      } catch {
        // Revert if error (optional, or just ignore for secondary action)
        setLikedIds(prev => {
          const next = { ...prev }
          delete next[apartmentId]
          return next
        })
      }
    },
    [survey]
  )

  return {
    survey,
    results,
    isLoading,
    error,
    likedIds,
    hasSubmitted,
    locations,
    locationsLoaded,
    loadLocations,
    updateSurvey,
    clearResults,
    resetSurvey,
    submitSurvey,
    handleFeedback,
  }
}
export type UseRecommendationReturn = ReturnType<typeof useRecommendation>
