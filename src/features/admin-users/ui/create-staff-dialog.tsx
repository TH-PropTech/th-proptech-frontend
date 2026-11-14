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
import { Input } from '@/shared/ui/input'
import { createStaffUser } from '../api/admin-users-api'
import type { CreateStaffFormValues } from '../model/types'

interface CreateStaffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function CreateStaffDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateStaffDialogProps): React.ReactElement {
  const [formData, setFormData] = React.useState<CreateStaffFormValues>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  })
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [apiError, setApiError] = React.useState<string | null>(null)

  const resetForm = React.useCallback(() => {
    setFormData({
      fullName: '',
      email: '',
      phone: '',
      password: '',
    })
    setErrors({})
    setApiError(null)
  }, [])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Họ và tên không được để trống'
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Họ và tên phải có ít nhất 2 ký tự'
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!formData.email.trim()) {
      newErrors.email = 'Email không được để trống'
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = 'Email không đúng định dạng'
    }

    const phoneRegex = /(84|0[3|5|7|8|9])+([0-9]{8})\b/
    if (!formData.phone.trim()) {
      newErrors.phone = 'Số điện thoại không được để trống'
    } else if (!phoneRegex.test(formData.phone.trim())) {
      newErrors.phone = 'Số điện thoại không hợp lệ (gồm 10 số)'
    }

    if (!formData.password) {
      newErrors.password = 'Mật khẩu không được để trống'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Mật khẩu phải có ít nhất 8 ký tự'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setApiError(null)

    if (!validate()) return

    setIsSubmitting(true)
    try {
      await createStaffUser({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      })
      onOpenChange(false)
      resetForm()
      onSuccess()
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : 'Không thể tạo tài khoản nhân viên. Vui lòng thử lại.'
      setApiError(errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Tạo nhanh tài khoản nhân viên</DialogTitle>
            <DialogDescription>
              Tài khoản sẽ được kích hoạt ngay với vai trò Nhân viên vận hành
              (staff) để xử lý duyệt tin, KYC và hợp đồng.
            </DialogDescription>
          </DialogHeader>

          {apiError && (
            <div className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {apiError}
            </div>
          )}

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <label
                htmlFor="staff-name"
                className="text-sm font-medium text-foreground"
              >
                Họ và tên <span className="text-destructive">*</span>
              </label>
              <Input
                id="staff-name"
                placeholder="Ví dụ: Nguyễn Văn Vận Hành"
                value={formData.fullName}
                onChange={e =>
                  setFormData(prev => ({ ...prev, fullName: e.target.value }))
                }
                disabled={isSubmitting}
              />
              {errors.fullName && (
                <p className="text-xs text-destructive">{errors.fullName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="staff-email"
                className="text-sm font-medium text-foreground"
              >
                Email công việc <span className="text-destructive">*</span>
              </label>
              <Input
                id="staff-email"
                type="email"
                placeholder="staff@thproptech.vn"
                value={formData.email}
                onChange={e =>
                  setFormData(prev => ({ ...prev, email: e.target.value }))
                }
                disabled={isSubmitting}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="staff-phone"
                className="text-sm font-medium text-foreground"
              >
                Số điện thoại liên hệ{' '}
                <span className="text-destructive">*</span>
              </label>
              <Input
                id="staff-phone"
                placeholder="0912345678"
                value={formData.phone}
                onChange={e =>
                  setFormData(prev => ({ ...prev, phone: e.target.value }))
                }
                disabled={isSubmitting}
              />
              {errors.phone && (
                <p className="text-xs text-destructive">{errors.phone}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="staff-password"
                className="text-sm font-medium text-foreground"
              >
                Mật khẩu ban đầu <span className="text-destructive">*</span>
              </label>
              <Input
                id="staff-password"
                type="password"
                placeholder="Tối thiểu 8 ký tự"
                value={formData.password}
                onChange={e =>
                  setFormData(prev => ({ ...prev, password: e.target.value }))
                }
                disabled={isSubmitting}
              />
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password}</p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
