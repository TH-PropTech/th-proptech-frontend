'use client'

import * as React from 'react'
import { Button } from '@/shared/ui/button'
import { apiClient, ApiClientError } from '@/shared/api/api-client'
import { toast } from 'sonner'
import { Edit3, X } from 'lucide-react'

export const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/
// Giữ đồng bộ với backend (update-user-profile.dto.ts) và mobile (profile-edit-modal.tsx)
export const FULL_NAME_MIN_LENGTH = 2
export const FULL_NAME_MAX_LENGTH = 100

type ProfileField = 'fullName' | 'phone'
type FieldErrors = Partial<Record<ProfileField, string>>

const FIELDS: readonly ProfileField[] = ['fullName', 'phone']

interface ProfileEditFormProps {
  initialFullName: string
  initialPhone?: string
  onClose: () => void
  onSuccess: (updated: { fullName: string; phone?: string }) => void
}

function validateProfile(
  fullName: string,
  phone: string,
  hadPhone: boolean
): FieldErrors {
  const errors: FieldErrors = {}
  if (
    fullName.length < FULL_NAME_MIN_LENGTH ||
    fullName.length > FULL_NAME_MAX_LENGTH
  ) {
    errors.fullName = `Họ tên phải dài từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự`
  }
  if (!phone && hadPhone) {
    errors.phone = 'Không thể để trống số điện thoại'
  } else if (phone && !VN_PHONE_REGEX.test(phone)) {
    errors.phone = 'Số điện thoại không đúng định dạng Việt Nam'
  }
  return errors
}

/** Backend trả lỗi theo trường tại `body.details.errors[{field,message}]`. */
function readServerFieldErrors(err: ApiClientError): FieldErrors {
  const details = err.body?.details as
    | { errors?: { field?: string; message?: string }[] }
    | undefined
  const result: FieldErrors = {}
  for (const item of details?.errors ?? []) {
    const field = FIELDS.find(f => f === item.field)
    if (field && item.message && !result[field]) result[field] = item.message
  }
  return result
}

function persistLocalUser(payload: {
  fullName?: string
  phone?: string
}): void {
  try {
    const stored = localStorage.getItem('user')
    if (!stored) return
    const u = JSON.parse(stored)
    if (payload.fullName) u.name = payload.fullName
    if (payload.phone) u.phone = payload.phone
    localStorage.setItem('user', JSON.stringify(u))
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Failed to update local user storage:', err)
    }
  }
}

export function ProfileEditForm({
  initialFullName,
  initialPhone = '',
  onClose,
  onSuccess,
}: ProfileEditFormProps): React.ReactElement {
  const [fullName, setFullName] = React.useState(initialFullName)
  const [phone, setPhone] = React.useState(initialPhone)
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [generalError, setGeneralError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const clearFieldError = (field: ProfileField) =>
    setFieldErrors(prev => ({ ...prev, [field]: undefined }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError(null)

    const trimmedName = fullName.trim()
    const trimmedPhone = phone.trim()
    const errors = validateProfile(
      trimmedName,
      trimmedPhone,
      initialPhone.trim() !== ''
    )
    if (errors.fullName || errors.phone) {
      setFieldErrors(errors)
      return
    }

    const payload: { fullName?: string; phone?: string } = {}
    if (trimmedName !== initialFullName.trim()) payload.fullName = trimmedName
    if (trimmedPhone && trimmedPhone !== initialPhone.trim()) {
      payload.phone = trimmedPhone
    }
    if (!payload.fullName && !payload.phone) {
      onClose()
      return
    }

    setIsSubmitting(true)
    try {
      await apiClient.patch('/users/me', payload)
      persistLocalUser(payload)
      toast.success('Cập nhật thông tin hồ sơ thành công!')
      onSuccess({ fullName: trimmedName, phone: trimmedPhone })
      onClose()
    } catch (err) {
      const is400 = err instanceof ApiClientError && err.status === 400
      const serverErrors = is400 ? readServerFieldErrors(err) : {}
      if (serverErrors.fullName || serverErrors.phone) {
        setFieldErrors(serverErrors)
      } else if (is400) {
        setGeneralError(
          (err as ApiClientError).body?.message ||
            'Thông tin cập nhật không hợp lệ'
        )
      } else {
        setGeneralError(
          err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ'
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-xl border border-border space-y-5 animate-in fade-in zoom-in-95 duration-150 text-left">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <Edit3 className="h-4.5 w-4.5 text-primary" />
            <h3 className="font-marketing text-base font-bold text-fg">
              Chỉnh sửa thông tin cá nhân
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-muted hover:text-fg hover:bg-surface-muted transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-full-name"
              className="text-xs font-bold text-fg block"
            >
              Tên hiển thị
            </label>
            <input
              id="profile-full-name"
              type="text"
              value={fullName}
              aria-invalid={fieldErrors.fullName ? true : undefined}
              onChange={e => {
                setFullName(e.target.value)
                if (fieldErrors.fullName) clearFieldError('fullName')
              }}
              placeholder="Nhập tên hiển thị"
              className={`w-full border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface focus:outline-none focus:ring-1 ${
                fieldErrors.fullName
                  ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
                  : 'border-border focus:border-primary focus:ring-primary/20'
              }`}
            />
            {fieldErrors.fullName ? (
              <p
                role="alert"
                className="text-[11px] text-destructive font-medium mt-1"
              >
                {fieldErrors.fullName}
              </p>
            ) : (
              <p className="text-[11px] text-muted mt-1">
                Họ tên trên hợp đồng lấy theo CCCD đã xác minh.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-phone"
              className="text-xs font-bold text-fg block"
            >
              Số điện thoại
            </label>
            <input
              id="profile-phone"
              type="tel"
              aria-invalid={fieldErrors.phone ? true : undefined}
              value={phone}
              onChange={e => {
                setPhone(e.target.value)
                if (fieldErrors.phone) clearFieldError('phone')
              }}
              placeholder="Ví dụ: 0912345678 hoặc +84912345678"
              className={`w-full border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface focus:outline-none focus:ring-1 ${
                fieldErrors.phone
                  ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
                  : 'border-border focus:border-primary focus:ring-primary/20'
              }`}
            />
            {fieldErrors.phone && (
              <p
                role="alert"
                className="text-[11px] text-destructive font-medium mt-1"
              >
                {fieldErrors.phone}
              </p>
            )}
          </div>

          {generalError && (
            <p
              role="alert"
              className="text-[11px] text-destructive font-medium"
            >
              {generalError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 text-xs rounded-full px-4"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              className="h-9 text-xs rounded-full px-5 font-bold"
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
