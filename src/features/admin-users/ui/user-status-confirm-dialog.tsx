'use client'

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { updateUserStatus } from '../api/admin-users-api'
import type { AdminUserItem } from '../model/types'

interface UserStatusConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserItem | null
  onSuccess: () => void
}

export function UserStatusConfirmDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: UserStatusConfirmDialogProps): React.ReactElement | null {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  if (!user) return null

  const isLocking = user.status !== 'suspended'
  const newStatus = isLocking ? 'suspended' : 'active'

  const handleConfirm = async () => {
    setError(null)
    setIsSubmitting(true)
    try {
      await updateUserStatus(user._id, newStatus)
      onOpenChange(false)
      onSuccess()
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái tài khoản. Vui lòng thử lại.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {isLocking ? 'Tạm khóa tài khoản' : 'Mở khóa tài khoản'}
          </DialogTitle>
          <DialogDescription className="pt-2">
            {isLocking ? (
              <>
                Bạn có chắc chắn muốn tạm khóa tài khoản{' '}
                <strong className="text-foreground">{user.fullName}</strong> (
                {user.email})? Người dùng sẽ bị từ chối đăng nhập vào hệ thống
                ngay sau khi bị khóa.
              </>
            ) : (
              <>
                Bạn có chắc chắn muốn mở khóa tài khoản{' '}
                <strong className="text-foreground">{user.fullName}</strong> (
                {user.email})? Người dùng sẽ được khôi phục quyền đăng nhập bình
                thường.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant={isLocking ? 'danger' : 'default'}
            onClick={handleConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Đang xử lý...'
              : isLocking
                ? 'Xác nhận khóa'
                : 'Xác nhận mở khóa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
