'use client'

import { Wallet } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { LandlordPayoutHistory } from './landlord-payout-history'
import { LandlordWallet } from './landlord-wallet'
import type { UseProfileReturn } from '../model/use-profile'

/** Ví nhận tiền dành cho Chủ nhà; hướng dẫn chuyển vai trò nếu đang ở chế độ Khách thuê. */
export function TabWallet({
  profile,
}: {
  profile: UseProfileReturn
}): React.ReactElement {
  if (profile.role !== 'landlord') {
    return (
      <Card className="border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className="rounded-xl bg-primary-soft p-2.5 text-primary shrink-0"
              aria-hidden="true"
            >
              <Wallet className="h-5 w-5" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-fg">
                Ví nhận tiền dành cho Chủ nhà
              </h2>
              <p className="text-sm text-muted">
                Bạn đang ở chế độ Khách thuê. Chuyển sang vai trò Chủ nhà để
                liên kết ví nhận tiền thuê và theo dõi lịch sử giải ngân.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => profile.handleRoleChange('landlord')}
            className="shrink-0 bg-control text-on-control hover:opacity-90"
          >
            Chuyển sang vai trò Chủ nhà
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-5 mt-0 outline-none">
      <LandlordWallet />
      <LandlordPayoutHistory />
    </div>
  )
}
