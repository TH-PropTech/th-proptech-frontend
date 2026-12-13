'use client'

import * as React from 'react'
import { Bell, House, ShieldCheck } from 'lucide-react'
import { AlertList, SavedSearchesList } from '@/features/saved-searches'
import { MyReportsList } from '@/features/safety-reports'
import { RentalNeedsForm } from '@/features/ai-recommendation'

export type ProfileFeature =
  | 'saved-searches'
  | 'safety-reports'
  | 'rental-needs'

interface ProfileFeatureHubProps {
  feature: ProfileFeature
}

const PANEL_CLASS = 'rounded-2xl border border-border bg-surface p-6 shadow-sm'

export function ProfileFeatureHub({
  feature,
}: ProfileFeatureHubProps): React.ReactElement {
  if (feature === 'saved-searches') {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={PANEL_CLASS} aria-labelledby="saved-searches-title">
          <h2
            id="saved-searches-title"
            className="mb-4 flex items-center gap-2 text-lg font-bold text-fg"
          >
            <Bell className="h-5 w-5 text-primary" /> Bộ lọc đã lưu
          </h2>
          <SavedSearchesList />
        </section>
        <section className={PANEL_CLASS} aria-labelledby="search-alerts-title">
          <h2
            id="search-alerts-title"
            className="mb-4 flex items-center gap-2 text-lg font-bold text-fg"
          >
            <Bell className="h-5 w-5 text-primary" /> Cảnh báo phù hợp
          </h2>
          <AlertList />
        </section>
      </div>
    )
  }

  if (feature === 'rental-needs') {
    return (
      <section className={PANEL_CLASS} aria-labelledby="rental-needs-title">
        <h2
          id="rental-needs-title"
          className="mb-1 flex items-center gap-2 text-lg font-bold text-fg"
        >
          <House className="h-5 w-5 text-primary" /> Nhu cầu thuê nhà
        </h2>
        <p className="mb-5 text-sm text-muted">
          Cho chúng tôi biết ngân sách và khu vực bạn muốn ở. Căn hộ phù hợp sẽ
          hiện ở trang chủ và được đánh dấu trong danh sách căn hộ.
        </p>
        <RentalNeedsForm />
      </section>
    )
  }

  return (
    <section className={PANEL_CLASS} aria-labelledby="safety-reports-title">
      <h2
        id="safety-reports-title"
        className="mb-4 flex items-center gap-2 text-lg font-bold text-fg"
      >
        <ShieldCheck className="h-5 w-5 text-primary" /> Báo cáo an toàn của tôi
      </h2>
      <MyReportsList />
    </section>
  )
}
