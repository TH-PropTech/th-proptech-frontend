'use client'

import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getReceivedRentalApplications,
  respondToRentalApplication,
  isApplicationRevisionStaleError,
  type RentalApplicationItem,
  type RentalApplicationList,
} from '../api/rental-application-api'
import { getRespondErrorMessage } from '../lib/application-labels'
import {
  countApplicationsByFilter,
  filterApplications,
  parseApplicationFilter,
  sortApplications,
  type ApplicationFilterStatus,
} from '../lib/application-list-helpers'

export type { ApplicationFilterStatus }

export interface RespondApplicationParams {
  id: string
  status: 'accepted' | 'rejected'
  reasonCode: string
  note?: string | undefined
  expectedRevision?: number | undefined
}

export function useLandlordApplications() {
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const urlFilter = parseApplicationFilter(searchParams?.get('filter'))
  const [prevUrlFilter, setPrevUrlFilter] = React.useState(urlFilter)
  const [filter, setFilterState] =
    React.useState<ApplicationFilterStatus>(urlFilter)

  if (prevUrlFilter !== urlFilter) {
    setPrevUrlFilter(urlFilter)
    setFilterState(urlFilter)
  }

  const setFilter = React.useCallback((next: ApplicationFilterStatus) => {
    setFilterState(next)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (next === 'all') {
        params.delete('filter')
      } else {
        params.set('filter', next)
      }
      const query = params.toString()
      const nextUrl = query
        ? `${window.location.pathname}?${query}`
        : window.location.pathname
      window.history.replaceState(null, '', nextUrl)
    }
  }, [])

  const [selectedApplication, setSelectedApplication] =
    React.useState<RentalApplicationItem | null>(null)

  const query = useQuery<RentalApplicationList>({
    queryKey: ['rental-applications', 'received'],
    queryFn: getReceivedRentalApplications,
  })

  const applications = React.useMemo(
    () => query.data?.items ?? [],
    [query.data?.items]
  )

  const counts: {
    all: number
    pending: number
    accepted: number
    rejected: number
    'has-contract'?: number
  } = React.useMemo(
    () => countApplicationsByFilter(applications),
    [applications]
  )

  const filteredApplications = React.useMemo(
    () =>
      sortApplications(filterApplications(applications, filter), 'landlord'),
    [applications, filter]
  )

  const respondMutation = useMutation({
    mutationFn: async (params: RespondApplicationParams) => {
      const { id, ...input } = params
      return respondToRentalApplication(id, input)
    },
    onSuccess: updatedApp => {
      const isAccepted = updatedApp.status === 'accepted'
      toast.success(
        isAccepted
          ? 'Đã chấp thuận hồ sơ thuê! Hệ thống đã tạo bản nháp hợp đồng.'
          : 'Đã từ chối hồ sơ thuê.'
      )
      queryClient.invalidateQueries({
        queryKey: ['rental-applications', 'received'],
      })
      setSelectedApplication(null)
    },
    onError: (err: unknown) => {
      toast.error(
        getRespondErrorMessage(err, isApplicationRevisionStaleError(err))
      )
      queryClient.invalidateQueries({
        queryKey: ['rental-applications', 'received'],
      })
    },
  })

  return {
    applications: filteredApplications,
    allApplications: applications,
    counts,
    filter,
    setFilter,
    selectedApplication,
    setSelectedApplication,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    respond: respondMutation.mutateAsync,
    isResponding: respondMutation.isPending,
  }
}
