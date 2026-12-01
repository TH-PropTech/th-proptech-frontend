'use client'

import * as React from 'react'
import { readApiErrorCode } from '@/shared/api'
import {
  acceptTerminationRequest,
  acknowledgeTerminationRequest,
  cancelTerminationRequest,
  createTerminationRequest,
  getTerminationGrounds,
  getTerminationRequests,
  isTerminationOpen,
  objectTerminationRequest,
  rejectTerminationRequest,
  type CreateTerminationInput,
  type TerminationGround,
  type TerminationRequest,
} from '../api/termination'

const ERROR_MESSAGES: Record<string, string> = {
  CONTRACT_TERMINATION_ACCESS_DENIED:
    'Bạn không có quyền thực hiện thao tác này với hợp đồng.',
  CONTRACT_TERMINATION_ALREADY_OPEN:
    'Hợp đồng đang có một yêu cầu chấm dứt chưa hoàn tất.',
  CONTRACT_TERMINATION_REQUIRES_ACTIVE:
    'Chỉ hợp đồng đang hiệu lực mới chấm dứt được.',
  TERMINATION_NOTICE_TOO_SHORT:
    'Ngày chấm dứt quá sớm so với thời hạn báo trước tối thiểu.',
  TERMINATION_GROUND_NOT_ALLOWED_FOR_ROLE:
    'Căn cứ này không áp dụng cho vai trò của bạn.',
  TERMINATION_EFFECTIVE_DATE_INVALID: 'Ngày chấm dứt không hợp lệ.',
  TERMINATION_EFFECTIVE_DATE_AFTER_END:
    'Ngày chấm dứt không được sau ngày hết hạn hợp đồng.',
  TERMINATION_CONTRACT_ENDS_BEFORE_NOTICE:
    'Hợp đồng hết hạn trước khi đủ thời hạn báo trước, sẽ tự kết thúc khi hết hạn.',
}

export function describeTerminationError(
  cause: unknown,
  fallback = 'Không thực hiện được. Vui lòng thử lại.'
): string {
  const code = readApiErrorCode(cause)
  return (code ? ERROR_MESSAGES[code] : undefined) ?? fallback
}

export interface UseContractTermination {
  requests: TerminationRequest[]
  grounds: TerminationGround[]
  openRequest: TerminationRequest | null
  isLoading: boolean
  loadError: string | null
  busy: boolean
  actionError: string | null
  reload: () => Promise<void>
  create: (input: CreateTerminationInput) => Promise<boolean>
  accept: (requestId: string) => Promise<boolean>
  reject: (requestId: string, note: string) => Promise<boolean>
  cancel: (requestId: string) => Promise<boolean>
  acknowledge: (requestId: string) => Promise<boolean>
  objectTo: (requestId: string, note: string) => Promise<boolean>
}

export function useContractTermination(
  contractId: string,
  onChanged?: () => void
): UseContractTermination {
  const [requests, setRequests] = React.useState<TerminationRequest[]>([])
  const [grounds, setGrounds] = React.useState<TerminationGround[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [actionError, setActionError] = React.useState<string | null>(null)

  const reload = React.useCallback(async (): Promise<void> => {
    try {
      const [list, groundList] = await Promise.all([
        getTerminationRequests(contractId),
        getTerminationGrounds(contractId),
      ])
      setRequests(list)
      setGrounds(groundList)
      setLoadError(null)
    } catch (cause: unknown) {
      setLoadError(
        describeTerminationError(cause, 'Không tải được thông tin chấm dứt.')
      )
    } finally {
      setIsLoading(false)
    }
  }, [contractId])

  React.useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      if (!cancelled) void reload()
    })
    return () => {
      cancelled = true
    }
  }, [reload])

  const run = React.useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true)
      setActionError(null)
      try {
        await action()
        await reload()
        onChanged?.()
        return true
      } catch (cause: unknown) {
        setActionError(describeTerminationError(cause))
        return false
      } finally {
        setBusy(false)
      }
    },
    [reload, onChanged]
  )

  return {
    requests,
    grounds,
    openRequest: requests.find(isTerminationOpen) ?? null,
    isLoading,
    loadError,
    busy,
    actionError,
    reload,
    create: input => run(() => createTerminationRequest(contractId, input)),
    accept: id =>
      run(() => {
        const target = requests.find(item => item._id === id)
        if (!target) {
          return Promise.reject(new Error('TERMINATION_REQUEST_NOT_FOUND'))
        }
        return acceptTerminationRequest(contractId, id, target.documentHash)
      }),
    reject: (id, note) =>
      run(() => rejectTerminationRequest(contractId, id, note)),
    cancel: id => run(() => cancelTerminationRequest(contractId, id)),
    acknowledge: id => run(() => acknowledgeTerminationRequest(contractId, id)),
    objectTo: (id, note) =>
      run(() => objectTerminationRequest(contractId, id, note)),
  }
}
