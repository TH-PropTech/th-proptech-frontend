import { apiClient } from '@/shared/api'

export type MaintenanceRequestStatus = 'pending' | 'resolved'

export interface MaintenanceRequest {
  id: string
  description: string
  images: string[]
  status: MaintenanceRequestStatus
  resolutionNote: string | null
  createdAt: string
  resolvedAt: string | null
}

export interface CreateMaintenanceRequestInput {
  description: string
  images?: string[]
}

const base = (contractId: string): string =>
  `/contracts/${encodeURIComponent(contractId)}/maintenance-requests`

export const getMaintenanceRequests = (
  contractId: string
): Promise<MaintenanceRequest[]> =>
  apiClient.get<MaintenanceRequest[]>(base(contractId))

export const createMaintenanceRequest = (
  contractId: string,
  input: CreateMaintenanceRequestInput
): Promise<MaintenanceRequest> =>
  apiClient.post<MaintenanceRequest>(base(contractId), input)

export const resolveMaintenanceRequest = (
  contractId: string,
  requestId: string,
  note?: string
): Promise<MaintenanceRequest> =>
  apiClient.patch<MaintenanceRequest>(
    `${base(contractId)}/${encodeURIComponent(requestId)}/resolve`,
    note ? { note } : {}
  )
