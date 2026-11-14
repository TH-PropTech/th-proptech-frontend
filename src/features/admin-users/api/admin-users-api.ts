import { apiClient } from '@/shared/api'
import type {
  AdminUserItem,
  CreateStaffFormValues,
  UsersFilter,
  UsersListResponse,
} from '../model/types'

export async function fetchUsers(
  filter: UsersFilter
): Promise<UsersListResponse> {
  const params = new URLSearchParams()
  if (filter.search) params.set('search', filter.search)
  if (filter.role && filter.role !== 'all') params.set('role', filter.role)
  if (filter.status && filter.status !== 'all')
    params.set('status', filter.status)
  params.set('page', String(filter.page))
  params.set('limit', String(filter.limit))

  const queryString = params.toString()
  const url = queryString ? `/users?${queryString}` : '/users'

  const res = await apiClient.get<UsersListResponse | AdminUserItem[]>(url)

  if (Array.isArray(res)) {
    return {
      items: res,
      total: res.length,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.ceil(res.length / filter.limit) || 1,
    }
  }

  return res
}

export function updateUserRole(
  userId: string,
  roles: string[]
): Promise<{ success: boolean; userId: string; roles: string[] }> {
  return apiClient.patch<{ success: boolean; userId: string; roles: string[] }>(
    `/users/${userId}/role`,
    { roles }
  )
}

export function updateUserStatus(
  userId: string,
  status: 'active' | 'suspended'
): Promise<{ success: boolean; userId: string; status: string }> {
  return apiClient.patch<{ success: boolean; userId: string; status: string }>(
    `/users/${userId}/status`,
    { status }
  )
}

export function createStaffUser(
  data: CreateStaffFormValues
): Promise<AdminUserItem> {
  return apiClient.post<AdminUserItem>('/users/staff', data)
}
