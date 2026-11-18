'use client'

import { useState, type ReactElement } from 'react'
import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'

/** Mã lý do backend trả khi tài khoản đang xem chưa xác thực danh tính. */
export const KYC_NOT_VERIFIED_REASON = 'KYC_NOT_VERIFIED'

/** Trang hồ sơ tự mở biểu mẫu xác thực eKYC khi có `kyc=true`. */
export const KYC_VERIFY_HREF = '/profile?kyc=true'

export interface KycRequiredDialogProps {
  /** `signingEligibility.reasonCode` của người đang xem. */
  reasonCode: string | null | undefined
}

/**
 * Báo ngay khi vào bước ký mà tài khoản đang xem (chủ nhà hoặc khách thuê) chưa
 * xác thực eKYC, rồi đưa sang màn xác thực. Đóng hộp thoại thì không tự mở lại.
 */
export function KycRequiredDialog({
  reasonCode,
}: KycRequiredDialogProps): ReactElement | null {
  const router = useRouter()
  const [dismissed, setDismissed] = useState(false)
  const needsKyc = reasonCode === KYC_NOT_VERIFIED_REASON

  if (!needsKyc) return null

  return (
    <Dialog
      open={!dismissed}
      onOpenChange={open => {
        if (!open) setDismissed(true)
      }}
    >
      <DialogContent className="bg-surface" data-testid="kyc-required-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert
              className="h-5 w-5 text-[var(--warning)]"
              aria-hidden="true"
            />
            Cần xác thực danh tính để ký
          </DialogTitle>
          <DialogDescription>
            Tài khoản của bạn chưa hoàn tất định danh điện tử (eKYC). Hệ thống
            cần số CCCD đã được duyệt để cấp chứng thư số VNPT SmartCA và ký hợp
            đồng. Hoàn tất xác thực rồi quay lại bước ký.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDismissed(true)}
          >
            Để sau
          </Button>
          <Button
            type="button"
            data-testid="kyc-required-verify"
            onClick={() => router.push(KYC_VERIFY_HREF as Route)}
          >
            Xác thực ngay
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
