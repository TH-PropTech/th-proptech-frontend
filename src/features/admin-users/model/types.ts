export interface AdminUserItem {
  _id: string
  fullName: string
  email: string
  phone: string
  roles: string[]
  status: 'active' | 'suspended' | 'inactive'
  kycStatus?: 'not-started' | 'pending' | 'verified' | 'rejected'
  walletAddress?: string | null
  digitalSignature?: {
    status: string
    provider?: string
    serialNumber?: string
  }
  createdAt?: string
  updatedAt?: string
  hasPin?: boolean
  twoFactorEnabled?: boolean
}

export type RoleFilterValue = 'all' | 'customer' | 'staff' | 'admin'
export type StatusFilterValue = 'all' | 'active' | 'suspended' | 'inactive'

export interface UsersFilter {
  search: string
  role: RoleFilterValue
  status: StatusFilterValue
  page: number
  limit: number
}

export interface UsersListResponse {
  items: AdminUserItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface CreateStaffFormValues {
  fullName: string
  email: string
  phone: string
  password: string
}
