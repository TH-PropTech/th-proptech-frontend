'use client'

import * as React from 'react'
import { HomeHeader } from '@/widgets/home-dashboard/ui/home-header'
import { Footer } from '@/shared/ui/footer'
import { RecommendationWorkspace } from '@/features/ai-recommendation'
import { useCurrentUserId } from '@/features/direct-messaging'

/** Trang riêng cho Trợ lý gợi ý căn hộ AI (Naive Bayes). */
export function AiRecommendationPage(): React.ReactElement {
  const isAuthenticated = useCurrentUserId() !== null

  return (
    <div className="min-h-screen bg-[#faf7f2] text-fg">
      <HomeHeader />
      {/* Header cố định: chừa chỗ để không che nội dung */}
      <main className="pt-20 sm:pt-24">
        <RecommendationWorkspace isAuthenticated={isAuthenticated} />
      </main>
      <Footer />
    </div>
  )
}
