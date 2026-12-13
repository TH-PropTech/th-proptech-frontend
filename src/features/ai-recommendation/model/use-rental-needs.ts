'use client'

import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { rentalNeedsApi } from '../api/rental-needs-api'
import { recommendationApi } from '../api/recommendation-api'
import { MY_RECOMMENDATIONS_KEY } from './use-my-recommendations'
import type {
  RecommendationLocation,
  RentalNeeds,
  RentalNeedsInput,
} from './types'

export const RENTAL_NEEDS_KEY = ['rental-needs', 'me'] as const

export const DEFAULT_RENTAL_NEEDS: RentalNeedsInput = {
  monthlyBudget: 5_000_000,
  city: '',
  ward: '',
  bedrooms: 1,
  needsGym: false,
  needsParking: false,
}

function toInput(needs: RentalNeeds): RentalNeedsInput {
  return {
    monthlyBudget: needs.monthlyBudget,
    city: needs.city,
    ward: needs.ward,
    bedrooms: needs.bedrooms,
    needsGym: needs.needsGym,
    needsParking: needs.needsParking,
  }
}

export interface UseRentalNeedsResult {
  form: RentalNeedsInput
  setField: <K extends keyof RentalNeedsInput>(
    key: K,
    value: RentalNeedsInput[K]
  ) => void
  locations: RecommendationLocation[]
  /** Phường của Tỉnh/Thành đang chọn. */
  wards: RecommendationLocation['wards']
  /** ISO time lần lưu gần nhất; `null` khi chưa từng lưu. */
  savedAt: string | null
  isLoading: boolean
  isSaving: boolean
  saveError: string | null
  justSaved: boolean
  save: () => Promise<void>
}

/** Tải, chỉnh và lưu (ghi đè) nhu cầu thuê nhà của người dùng. */
export function useRentalNeeds(): UseRentalNeedsResult {
  const queryClient = useQueryClient()
  const needsQuery = useQuery({
    queryKey: RENTAL_NEEDS_KEY,
    queryFn: () => rentalNeedsApi.get(),
    retry: false,
  })
  const locationsQuery = useQuery({
    queryKey: ['recommendations', 'locations'],
    queryFn: () => recommendationApi.getLocations(),
    retry: false,
    staleTime: 5 * 60_000,
  })

  const locations = React.useMemo(
    () => locationsQuery.data ?? [],
    [locationsQuery.data]
  )
  const [draft, setDraft] = React.useState<RentalNeedsInput | null>(null)
  const [justSaved, setJustSaved] = React.useState(false)

  // Giá trị nền: bản đã lưu, nếu chưa có thì mặc định với Tỉnh/Thành nhiều căn nhất
  const base = React.useMemo<RentalNeedsInput>(() => {
    if (needsQuery.data) return toInput(needsQuery.data)
    return { ...DEFAULT_RENTAL_NEEDS, city: locations[0]?.city ?? '' }
  }, [needsQuery.data, locations])
  const form = draft ?? base

  const setField = React.useCallback(
    <K extends keyof RentalNeedsInput>(key: K, value: RentalNeedsInput[K]) => {
      setJustSaved(false)
      setDraft(prev => {
        const next = { ...(prev ?? base), [key]: value }
        // Đổi Tỉnh/Thành thì Phường cũ không còn hợp lệ
        if (key === 'city') next.ward = ''
        return next
      })
    },
    [base]
  )

  const mutation = useMutation({
    mutationFn: (input: RentalNeedsInput) => rentalNeedsApi.save(input),
    onSuccess: saved => {
      queryClient.setQueryData(RENTAL_NEEDS_KEY, saved)
      void queryClient.invalidateQueries({ queryKey: MY_RECOMMENDATIONS_KEY })
      setDraft(null)
      setJustSaved(true)
    },
  })

  const save = React.useCallback(async (): Promise<void> => {
    setJustSaved(false)
    try {
      await mutation.mutateAsync(form)
    } catch {
      // Lỗi hiển thị qua saveError; giữ nguyên dữ liệu người dùng đã nhập
    }
  }, [mutation, form])

  const wards = React.useMemo(
    () => locations.find(l => l.city === form.city)?.wards ?? [],
    [locations, form.city]
  )

  return {
    form,
    setField,
    locations,
    wards,
    savedAt: needsQuery.data?.updatedAt ?? null,
    isLoading: needsQuery.isPending || locationsQuery.isPending,
    isSaving: mutation.isPending,
    saveError: mutation.error
      ? mutation.error.message || 'Không thể lưu nhu cầu. Vui lòng thử lại.'
      : null,
    justSaved,
    save,
  }
}
