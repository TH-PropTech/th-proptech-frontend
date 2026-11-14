'use client'

import * as React from 'react'
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { Input } from '@/shared/ui/input'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import {
  getUserRoleLabel,
  getRoleKeyFromRoles,
  getUserStatusLabel,
  getUserStatusBadgeVariant,
  getKycStatusLabel,
  getKycBadgeVariant,
} from '../model/admin-user-labels'
import type {
  AdminUserItem,
  RoleFilterValue,
  StatusFilterValue,
  UsersFilter,
} from '../model/types'

interface UsersTableProps {
  users: AdminUserItem[]
  total: number
  loading: boolean
  filter: UsersFilter
  onFilterChange: (filter: UsersFilter) => void
  onOpenCreateStaff: () => void
  onSelectUser: (user: AdminUserItem) => void
  onToggleStatus: (user: AdminUserItem) => void
  onRoleChange: (
    userId: string,
    roleKey: 'customer' | 'staff' | 'admin'
  ) => Promise<void>
  currentAdminEmail?: string
}

export function UsersTable({
  users,
  total,
  loading,
  filter,
  onFilterChange,
  onOpenCreateStaff,
  onSelectUser,
  onToggleStatus,
  onRoleChange,
  currentAdminEmail,
}: UsersTableProps): React.ReactElement {
  const [searchInput, setSearchInput] = React.useState(filter.search)
  const [updatingRoleId, setUpdatingRoleId] = React.useState<string | null>(
    null
  )

  // Debounce search update
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filter.search) {
        onFilterChange({ ...filter, search: searchInput, page: 1 })
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput, filter, onFilterChange])

  const totalPages = Math.ceil(total / filter.limit) || 1

  const handleRoleSelect = async (
    userId: string,
    newRoleKey: 'customer' | 'staff' | 'admin'
  ) => {
    setUpdatingRoleId(userId)
    try {
      await onRoleChange(userId, newRoleKey)
    } finally {
      setUpdatingRoleId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Thanh công cụ tìm kiếm, bộ lọc và nút thêm */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Tìm theo họ tên, email, SĐT..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          <Select
            value={filter.role}
            onValueChange={val =>
              onFilterChange({
                ...filter,
                role: val as RoleFilterValue,
                page: 1,
              })
            }
          >
            <SelectTrigger className="w-[160px] h-9">
              <SelectValue placeholder="Vai trò" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả vai trò</SelectItem>
              <SelectItem value="customer">Khách hàng</SelectItem>
              <SelectItem value="staff">Nhân viên</SelectItem>
              <SelectItem value="admin">Quản trị viên</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filter.status}
            onValueChange={val =>
              onFilterChange({
                ...filter,
                status: val as StatusFilterValue,
                page: 1,
              })
            }
          >
            <SelectTrigger className="w-[170px] h-9">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="active">Đang hoạt động</SelectItem>
              <SelectItem value="suspended">Bị tạm khóa</SelectItem>
              <SelectItem value="inactive">Chưa kích hoạt</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={onOpenCreateStaff}
          className="h-9 shrink-0 gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm nhân viên</span>
        </Button>
      </div>

      {/* Bảng danh sách người dùng */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Người dùng
                </th>
                <th scope="col" className="px-4 py-3">
                  Liên hệ
                </th>
                <th scope="col" className="px-4 py-3">
                  Vai trò (roles)
                </th>
                <th scope="col" className="px-4 py-3">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-3">
                  Định danh
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-8 text-center text-muted-foreground"
                  >
                    Đang tải danh sách người dùng...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-8 text-center text-muted-foreground"
                  >
                    Không tìm thấy người dùng nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                users.map(user => {
                  const isCurrentAdmin =
                    Boolean(currentAdminEmail) &&
                    user.email === currentAdminEmail
                  const roleKey = getRoleKeyFromRoles(user.roles)
                  const isUpdatingRole = updatingRoleId === user._id

                  return (
                    <tr
                      key={user._id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* Cột 1: Thông tin người dùng */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {user.fullName
                              ? user.fullName.charAt(0).toUpperCase()
                              : 'U'}
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium text-foreground block truncate">
                              {user.fullName || 'Chưa cập nhật tên'}
                            </span>
                            <span className="text-xs text-muted-foreground block truncate">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Cột 2: Liên hệ */}
                      <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                        {user.phone || 'Chưa cập nhật SĐT'}
                      </td>

                      {/* Cột 3: Đổi vai trò trực tiếp */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Select
                          value={roleKey}
                          onValueChange={val =>
                            handleRoleSelect(
                              user._id,
                              val as 'customer' | 'staff' | 'admin'
                            )
                          }
                          disabled={isUpdatingRole}
                        >
                          <SelectTrigger className="h-8 w-[170px] text-xs">
                            <SelectValue>
                              {getUserRoleLabel(user.roles)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="customer">Khách hàng</SelectItem>
                            <SelectItem value="staff">
                              Nhân viên vận hành
                            </SelectItem>
                            <SelectItem value="admin">Quản trị viên</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>

                      {/* Cột 4: Trạng thái tài khoản */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge variant={getUserStatusBadgeVariant(user.status)}>
                          {getUserStatusLabel(user.status)}
                        </Badge>
                      </td>

                      {/* Cột 5: Trạng thái KYC */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge variant={getKycBadgeVariant(user.kycStatus)}>
                          {getKycStatusLabel(user.kycStatus)}
                        </Badge>
                      </td>

                      {/* Cột 6: Thao tác */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => onSelectUser(user)}
                        >
                          Chi tiết
                        </Button>

                        {!isCurrentAdmin && (
                          <Button
                            variant={
                              user.status === 'suspended' ? 'outline' : 'danger'
                            }
                            size="sm"
                            className="h-8 px-2.5 text-xs"
                            onClick={() => onToggleStatus(user)}
                          >
                            {user.status === 'suspended' ? 'Mở khóa' : 'Khóa'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <div className="flex flex-col gap-3 px-4 py-3 border-t bg-muted/20 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
          <div>
            Hiển thị {users.length} trên tổng số {total} tài khoản
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span>
              Trang {filter.page} / {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                disabled={filter.page <= 1 || loading}
                onClick={() =>
                  onFilterChange({ ...filter, page: filter.page - 1 })
                }
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="sr-only">Trang trước</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                disabled={filter.page >= totalPages || loading}
                onClick={() =>
                  onFilterChange({ ...filter, page: filter.page + 1 })
                }
              >
                <ChevronRight className="h-4 w-4" />
                <span className="sr-only">Trang sau</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
