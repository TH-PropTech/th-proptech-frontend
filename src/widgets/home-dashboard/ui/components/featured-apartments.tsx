'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { Sparkles, Building } from 'lucide-react'
import type { FeaturedCard } from '../../model/home-apartment-stats'
import { ApartmentShowcaseCard } from './apartment-showcase-card'

const MAX_FEATURED_CARDS = 3

interface FeaturedApartmentsProps {
  apartments: FeaturedCard[]
  isApartmentsLoading: boolean
  /** Đã đăng nhập thì lời mời dẫn tới tab nhu cầu, chưa thì tới đăng nhập. */
  isAuthenticated: boolean
}

export function FeaturedApartments({
  apartments,
  isApartmentsLoading,
  isAuthenticated,
}: FeaturedApartmentsProps): React.ReactElement {
  const displayedResults = apartments.slice(0, MAX_FEATURED_CARDS)
  const isCatalogEmpty = displayedResults.length === 0
  const needsHref = (
    isAuthenticated ? '/profile?tab=rental-needs' : '/login'
  ) as Route

  return (
    <section className="mx-auto max-w-6xl px-6 py-12 md:px-10 relative z-20">
      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#9F3F2A] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#E9A23B] fill-[#E9A23B]/20" />
            Bộ sưu tập căn hộ tuyển chọn
          </span>
          <h2 className="mt-2 font-marketing text-2xl sm:text-3xl font-bold text-fg">
            Căn hộ nổi bật & minh bạch
          </h2>
        </div>
        <Link
          href={'/properties' as Route}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#9F3F2A] hover:underline"
        >
          Xem tất cả căn hộ
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
            />
          </svg>
        </Link>
      </div>

      {/* Lời mời khai nhu cầu: một dòng gọn */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E3D8D0] bg-[#FFFDF9] px-5 py-3">
        <p className="text-sm text-fg">
          Cho chúng tôi biết nhu cầu thuê nhà để nhận gợi ý riêng.
        </p>
        <Link
          href={needsHref}
          className="shrink-0 self-start sm:self-auto rounded-full bg-[#9F3F2A] hover:bg-[#833221] text-white font-bold text-xs px-4 py-2 transition-colors"
        >
          Thêm nhu cầu
        </Link>
      </div>

      {isApartmentsLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div
              key={i}
              className="overflow-hidden rounded-3xl border border-[#E3D8D0]/60 bg-white/50 p-1 animate-pulse"
            >
              <div className="h-52 w-full bg-[#E3D8D0]/30 rounded-2xl" />
              <div className="p-6 space-y-4">
                <div className="h-4 w-2/3 bg-[#E3D8D0]/40 rounded" />
                <div className="h-5 w-1/2 bg-[#E3D8D0]/40 rounded" />
                <div className="space-y-2 pt-2 border-t border-[#E3D8D0]/20">
                  <div className="h-3 w-full bg-[#E3D8D0]/30 rounded" />
                  <div className="h-3 w-4/5 bg-[#E3D8D0]/30 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : isCatalogEmpty ? (
        <div className="bg-[#FFFDF9] border border-[#E3D8D0] rounded-3xl p-10 text-center space-y-4 max-w-xl mx-auto shadow-sm">
          <Building className="w-12 h-12 text-[#8A7968]/60 mx-auto stroke-[1.5]" />
          <h3 className="text-base font-bold text-fg font-display">
            Chưa có căn hộ nào để hiển thị
          </h3>
          <p className="text-xs text-[#8A7968] font-body leading-relaxed">
            Hiện chưa có căn hộ đang cho thuê. Vui lòng quay lại sau hoặc xem
            toàn bộ danh sách căn hộ.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedResults.map(apt => (
            <ApartmentShowcaseCard
              key={apt.id}
              apartment={apt}
              badge={
                <span className="rounded-full bg-[#9F3F2A] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-white shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-white" />
                  Nổi bật
                </span>
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}
