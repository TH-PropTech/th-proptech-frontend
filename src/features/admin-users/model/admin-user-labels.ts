import type { AdminUserItem } from './types'

export function getUserRoleLabel(roles: string[] | undefined): string {
  if (!roles || roles.length === 0) return 'Chưa phân vai'
  if (roles.includes('admin')) return 'Quản trị viên'
  if (roles.includes('staff')) return 'Nhân viên vận hành'
  if (roles.includes('tenant') || roles.includes('landlord')) {
    return 'Khách hàng (Thuê & Cho thuê)'
  }
  return 'Khác'
}

export function getRoleKeyFromRoles(
  roles: string[] | undefined
): 'customer' | 'staff' | 'admin' {
  if (roles?.includes('admin')) return 'admin'
  if (roles?.includes('staff')) return 'staff'
  return 'customer'
}

export function getRolesFromRoleKey(
  key: 'customer' | 'staff' | 'admin'
): string[] {
  switch (key) {
    case 'admin':
      return ['admin']
    case 'staff':
      return ['staff']
    case 'customer':
    default:
      return ['tenant', 'landlord']
  }
}

export function getUserStatusLabel(status: AdminUserItem['status']): string {
  switch (status) {
    case 'active':
      return 'Đang hoạt động'
    case 'suspended':
      return 'Bị tạm khóa'
    case 'inactive':
      return 'Chưa kích hoạt'
    default:
      return status ?? 'Chưa xác định'
  }
}

export function getUserStatusBadgeVariant(
  status: AdminUserItem['status']
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'active':
      return 'default'
    case 'suspended':
      return 'destructive'
    case 'inactive':
    default:
      return 'secondary'
  }
}

export function getKycStatusLabel(
  kycStatus: AdminUserItem['kycStatus']
): string {
  switch (kycStatus) {
    case 'verified':
      return 'Đã xác thực'
    case 'pending':
      return 'Chờ xét duyệt'
    case 'rejected':
      return 'Bị từ chối'
    case 'not-started':
    default:
      return 'Chưa định danh'
  }
}

export function getKycBadgeVariant(
  kycStatus: AdminUserItem['kycStatus']
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (kycStatus) {
    case 'verified':
      return 'default'
    case 'pending':
      return 'secondary'
    case 'rejected':
      return 'destructive'
    case 'not-started':
    default:
      return 'outline'
  }
}
