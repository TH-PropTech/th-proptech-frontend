'use client'

import * as React from 'react'
import {
  UsersTable,
  CreateStaffDialog,
  UserStatusConfirmDialog,
  UserDetailDrawer,
  fetchUsers,
  updateUserRole,
  getRolesFromRoleKey,
  type AdminUserItem,
  type UsersFilter,
} from '@/features/admin-users'
import { AdminErrorState } from '@/shared/ui/admin-error-state'

export function UsersView(): React.ReactElement {
  const [users, setUsers] = React.useState<AdminUserItem[]>([])
  const [total, setTotal] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [filter, setFilter] = React.useState<UsersFilter>({
    search: '',
    role: 'all',
    status: 'all',
    page: 1,
    limit: 20,
  })

  const [createStaffOpen, setCreateStaffOpen] = React.useState(false)
  const [detailUser, setDetailUser] = React.useState<AdminUserItem | null>(null)
  const [statusUser, setStatusUser] = React.useState<AdminUserItem | null>(null)
  const [notification, setNotification] = React.useState<string | null>(null)

  const showNotification = (msg: string) => {
    setNotification(msg)
    setTimeout(() => setNotification(null), 4000)
  }

  const loadUsers = React.useCallback(
    async (currentFilter: UsersFilter = filter) => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchUsers(currentFilter)
        setUsers(res.items)
        setTotal(res.total)
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách người dùng. Vui lòng thử lại.'
        )
      } finally {
        setLoading(false)
      }
    },
    [filter]
  )

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers(filter)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [filter, loadUsers])

  const handleRoleChange = async (
    userId: string,
    roleKey: 'customer' | 'staff' | 'admin'
  ) => {
    const targetUser = users.find(u => u._id === userId)
    const newRoles = getRolesFromRoleKey(roleKey)
    try {
      await updateUserRole(userId, newRoles)
      showNotification(
        `Đã cập nhật vai trò cho người dùng ${targetUser?.fullName || ''} thành công.`
      )
      void loadUsers(filter)
    } catch (err: unknown) {
      showNotification(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật vai trò người dùng.'
      )
    }
  }

  const handleStatusChangeSuccess = () => {
    showNotification('Cập nhật trạng thái tài khoản thành công.')
    setStatusUser(null)
    if (detailUser && statusUser && detailUser._id === statusUser._id) {
      setDetailUser(null)
    }
    void loadUsers(filter)
  }

  const handleCreateStaffSuccess = () => {
    showNotification('Tạo tài khoản nhân viên mới thành công.')
    setFilter(prev => ({ ...prev, page: 1 }))
    void loadUsers({ ...filter, page: 1 })
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Quản lý người dùng
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Theo dõi tài khoản khách hàng, phân quyền vai trò nhân viên và quản
          trị viên trên hệ thống.
        </p>
      </div>

      {notification && (
        <div className="rounded-lg border bg-primary/10 border-primary/20 px-4 py-3 text-sm text-primary font-medium flex items-center justify-between">
          <span>{notification}</span>
          <button
            onClick={() => setNotification(null)}
            className="text-xs hover:underline"
          >
            Đóng
          </button>
        </div>
      )}

      {error ? (
        <AdminErrorState
          title="Không thể tải danh sách người dùng"
          message={error}
          onRetry={() => void loadUsers(filter)}
        />
      ) : (
        <UsersTable
          users={users}
          total={total}
          loading={loading}
          filter={filter}
          onFilterChange={setFilter}
          onOpenCreateStaff={() => setCreateStaffOpen(true)}
          onSelectUser={setDetailUser}
          onToggleStatus={setStatusUser}
          onRoleChange={handleRoleChange}
        />
      )}

      <CreateStaffDialog
        open={createStaffOpen}
        onOpenChange={setCreateStaffOpen}
        onSuccess={handleCreateStaffSuccess}
      />

      <UserStatusConfirmDialog
        open={Boolean(statusUser)}
        onOpenChange={open => !open && setStatusUser(null)}
        user={statusUser}
        onSuccess={handleStatusChangeSuccess}
      />

      <UserDetailDrawer
        open={Boolean(detailUser)}
        onOpenChange={open => !open && setDetailUser(null)}
        user={detailUser}
        onToggleStatus={setStatusUser}
      />
    </div>
  )
}
