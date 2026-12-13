'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { SlidersHorizontal } from 'lucide-react'
import {
  MatchBadge,
  PERSONAL_RECOMMENDATIONS_ANCHOR,
  type PersonalRecommendations as PersonalRecommendationsData,
} from '@/features/ai-recommendation'
import { ApartmentShowcaseCard } from './apartment-showcase-card'

const MAX_CARDS = 3
const RENTAL_NEEDS_HREF = '/profile?tab=rental-needs' as Route

interface PersonalRecommendationsProps {
  recommendations: PersonalRecommendationsData
}

/** Section "Gợi ý cho bạn": căn hộ theo nhu cầu thuê đã lưu. */
export function PersonalRecommendations({
  recommendations,
}: PersonalRecommendationsProps): React.ReactElement {
  const cards = recommendations.items.slice(0, MAX_CARDS)

  return (
    <section
      id={PERSONAL_RECOMMENDATIONS_ANCHOR}
      className="mx-auto max-w-6xl px-6 py-12 md:px-10 relative z-20 scroll-mt-24"
    >
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h2 className="font-marketing text-2xl sm:text-3xl font-bold text-fg">
            Gợi ý cho bạn
          </h2>
          <p className="mt-1.5 text-sm text-[#8A7968]">
            {recommendations.relaxed
              ? 'Gần với nhu cầu của bạn'
              : 'Dựa trên nhu cầu bạn đã lưu'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href={RENTAL_NEEDS_HREF}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#8A7968] hover:text-[#9F3F2A]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Chỉnh nhu cầu
          </Link>
          <Link
            href={'/properties' as Route}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#9F3F2A] hover:underline"
          >
            Xem tất cả căn hộ
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(item => (
          <ApartmentShowcaseCard
            key={item.id}
            apartment={item}
            badge={<MatchBadge />}
          />
        ))}
      </div>
    </section>
  )
}
