'use client'

import * as React from 'react'
import { Wrench } from 'lucide-react'
import { Card } from '@/shared/ui/card'
import { MaintenancePanel } from '@/features/contract-maintenance'
import { UseProfileReturn } from '../model/use-profile'

interface TabMaintenanceProps {
  profile: UseProfileReturn
}

/** Báo cáo & xử lý sự cố của hợp đồng đang chọn, dữ liệu thật từ backend. */
export function TabMaintenance({
  profile,
}: TabMaintenanceProps): React.ReactElement {
  const { role, liveContract } = profile

  // Khách thuê báo sự cố ở bước nhận nhà của hợp đồng; tab này chỉ dành cho chủ nhà.
  if (role !== 'landlord') return <></>

  if (!liveContract) {
    return (
      <Card className="bg-white border border-border rounded-3xl p-5 md:p-6 shadow-sm mt-0">
        <div className="py-12 border border-dashed border-border rounded-2xl flex flex-col items-center justify-center gap-2 text-center bg-surface-muted/10">
          <Wrench className="h-8 w-8 text-muted/50" />
          <p className="font-semibold text-fg text-sm">
            Chưa có hợp đồng để báo sự cố
          </p>
          <p className="text-xs text-muted max-w-sm">
            Yêu cầu bảo trì từ khách thuê sẽ hiện ở đây khi căn hộ có hợp đồng.
          </p>
        </div>
      </Card>
    )
  }

  return (
    <div className="mt-0 outline-none text-left">
      <MaintenancePanel
        key={liveContract._id}
        contractId={liveContract._id}
        role={role}
        contractActive={liveContract.status === 'active'}
      />
    </div>
  )
}
