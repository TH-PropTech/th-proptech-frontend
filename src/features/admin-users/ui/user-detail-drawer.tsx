'use client'

import * as React from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  getUserRoleLabel,
  getUserStatusLabel,
  getUserStatusBadgeVariant,
  getKycStatusLabel,
  getKycBadgeVariant,
} from '../model/admin-user-labels'
import type { AdminUserItem } from '../model/types'

interface UserDetailDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserItem | null
  onToggleStatus?: (user: AdminUserItem) => void
  isCurrentAdmin?: boolean
}

export function UserDetailDrawer({
  open,
  onOpenChange,
  user,
  onToggleStatus,
  isCurrentAdmin = false,
}: UserDetailDrawerProps): React.ReactElement | null {
  if (!user) return null

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Chưa cập nhật'
    try {
      return new Date(dateStr).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  const isSuspended = user.status === 'suspended'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-lg font-bold break-words">
                {user.fullName || 'Chưa cập nhật tên'}
              </SheetTitle>
              <SheetDescription className="text-sm truncate">
                {user.email}
              </SheetDescription>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant={getUserStatusBadgeVariant(user.status)}>
              {getUserStatusLabel(user.status)}
            </Badge>
            <Badge variant="outline">{getUserRoleLabel(user.roles)}</Badge>
            <Badge variant={getKycBadgeVariant(user.kycStatus)}>
              {getKycStatusLabel(user.kycStatus)}
            </Badge>
          </div>
        </SheetHeader>

        <div className="py-6 space-y-6">
          {/* Thông tin cơ bản */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Thông tin liên hệ & Hồ sơ
            </h4>
            <div className="rounded-lg border bg-card p-3 space-y-2.5 text-sm">
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Số điện thoại:</span>
                <span className="font-medium text-foreground">
                  {user.phone || 'Chưa cập nhật'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Mã tài khoản:</span>
                <span className="font-mono text-xs text-muted-foreground break-all">
                  {user._id}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Ngày tham gia:</span>
                <span className="text-foreground">
                  {formatDate(user.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* An toàn & Bảo mật */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Bảo mật & Định danh
            </h4>
            <div className="rounded-lg border bg-card p-3 space-y-2.5 text-sm">
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Xác minh KYC:</span>
                <span className="font-medium">
                  {getKycStatusLabel(user.kycStatus)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">
                  Xác thực 2 bước (2FA):
                </span>
                <span className="text-foreground">
                  {user.twoFactorEnabled ? 'Đã kích hoạt' : 'Chưa bật'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Mã PIN giao dịch:</span>
                <span className="text-foreground">
                  {user.hasPin ? 'Đã thiết lập' : 'Chưa thiết lập'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Chữ ký số:</span>
                <span className="text-foreground">
                  {user.digitalSignature?.provider
                    ? `${user.digitalSignature.provider} (${user.digitalSignature.status === 'active' ? 'Có hiệu lực' : 'Hết hiệu lực'})`
                    : 'Chưa kích hoạt'}
                </span>
              </div>
            </div>
          </div>

          {/* Lưu vết chống sửa đổi */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Lưu vết chống sửa đổi
            </h4>
            <div className="rounded-lg border bg-card p-3 space-y-2 text-sm">
              <span className="text-muted-foreground block text-xs">
                Địa chỉ ví xác thực hợp đồng:
              </span>
              <p className="font-mono text-xs break-all text-foreground bg-muted p-2 rounded">
                {user.walletAddress || 'Chưa liên kết ví'}
              </p>
            </div>
          </div>

          {/* Thao tác tài khoản */}
          <div className="pt-2">
            {!isCurrentAdmin && onToggleStatus && (
              <Button
                variant={isSuspended ? 'default' : 'danger'}
                className="w-full"
                onClick={() => onToggleStatus(user)}
              >
                {isSuspended
                  ? 'Mở khóa tài khoản'
                  : 'Tạm khóa tài khoản người dùng'}
              </Button>
            )}
            {isCurrentAdmin && (
              <p className="text-xs text-center text-muted-foreground italic">
                Đây là tài khoản quản trị của bạn (không thể tự khóa).
              </p>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
