import { readApiErrorCode } from '@/shared/api'
import type { MaintenanceRequestStatus } from '../api/maintenance-api'

export const MAINTENANCE_STATUS_LABELS: Record<
  MaintenanceRequestStatus,
  string
> = {
  pending: 'Chờ xử lý',
  resolved: 'Đã xử lý',
}

export const MAINTENANCE_DESCRIPTION_MIN = 10
export const MAINTENANCE_DESCRIPTION_MAX = 1000
export const MAINTENANCE_MAX_IMAGES = 5

const ERROR_LABELS: Record<string, string> = {
  MAINTENANCE_CONTRACT_NOT_ACTIVE:
    'Chỉ gửi được yêu cầu bảo trì khi hợp đồng đang có hiệu lực.',
  MAINTENANCE_LIMIT_REACHED: 'Hợp đồng đã đạt số yêu cầu bảo trì tối đa.',
  MAINTENANCE_ALREADY_RESOLVED:
    'Yêu cầu này đã được xử lý. Hãy tải lại danh sách.',
  MAINTENANCE_TENANT_ONLY: 'Chỉ Khách thuê của hợp đồng gửi được yêu cầu.',
  MAINTENANCE_LANDLORD_ONLY: 'Chỉ Chủ nhà của hợp đồng xử lý được yêu cầu.',
}

export function getMaintenanceErrorMessage(
  error: unknown,
  fallback: string
): string {
  const code = readApiErrorCode(error)
  return (code && ERROR_LABELS[code]) || fallback
}

export const formatDateTime = (value: string): string =>
  new Date(value).toLocaleString('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
