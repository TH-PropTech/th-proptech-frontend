'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { Route } from 'next'
import { Button } from '@/shared/ui/button'
import { useFavorites } from '@/shared/lib/use-favorites'
import { AuthRequiredModal } from '@/widgets/community-dashboard/ui/components/auth-required-modal'
import { MatchBadge } from '@/features/ai-recommendation'
import {
  formatRentPrice,
  getRentalAvailabilityPresentation,
  type RentalAvailabilityStatus,
} from '@/entities/properties'

interface Apartment {
  id: string
  title: string
  price: string
  priceNum: number
  area: string
  areaNum: number
  rooms: string
  category: string
  location: string
  tag: string
  tagText: string
  description: string
  isVerified: boolean
  hasMedia: boolean
  amenities: string[]
  image?: string
  gallery?: string[]
  rentalAvailabilityStatus?: RentalAvailabilityStatus
  rentalAvailabilityLabel?: string
}

interface ApartmentCardProps {
  apt: Apartment
  showCompareCheckbox?: boolean
  isSelected?: boolean
  onToggleCompare?: () => void
  disableCompare?: boolean
  /** Căn nằm trong gợi ý theo nhu cầu đã lưu của người xem. */
  isMatch?: boolean
}

export function ApartmentCard({
  apt,
  showCompareCheckbox = false,
  isSelected = false,
  onToggleCompare,
  disableCompare = false,
  isMatch = false,
}: ApartmentCardProps): React.ReactElement {
  const { isFavorite, toggleFavorite } = useFavorites()
  const [showAuthModal, setShowAuthModal] = React.useState(false)
  const favorite = isFavorite(apt.id)
  const availability = getRentalAvailabilityPresentation(apt)
  const availabilityClasses: Record<RentalAvailabilityStatus, string> = {
    available: 'bg-success-soft text-success',
    reserved: 'bg-warning-soft text-warning',
    'deposit-paid': 'bg-accent-soft text-primary',
    rented: 'bg-info-soft text-info',
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-white p-4 shadow-sm hover:translate-y-[-3px] hover:border-border-strong hover:shadow-md transition-all duration-300">
      <div>
        {/* Visual Card Top */}
        <div className="relative mb-3 flex h-32 flex-col justify-between rounded-lg border border-border bg-surface-muted p-3 overflow-hidden">
          {apt.image ? (
            <Image
              src={apt.image}
              alt={apt.title}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : (
            /* Grid background simulation */
            <div
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, var(--primary) 1.5px, transparent 0)',
                backgroundSize: '10px 10px',
              }}
            />
          )}
          {isMatch && (
            <MatchBadge className="absolute bottom-2.5 left-3 z-10" />
          )}
          {/* Overlay gradient to keep text/buttons readable */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {showCompareCheckbox && (
                <label
                  className="flex items-center gap-1 cursor-pointer rounded-full bg-black/60 backdrop-blur-sm px-2 py-0.5 text-[10px] text-white border border-white/20 hover:bg-black/80 transition-colors"
                  title="Chọn để so sánh căn hộ"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={disableCompare && !isSelected}
                    onChange={e => {
                      e.stopPropagation()
                      onToggleCompare?.()
                    }}
                    className="h-3 w-3 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={`Chọn so sánh căn hộ ${apt.title}`}
                  />
                  <span className="font-medium select-none">So sánh</span>
                </label>
              )}
              <span
                role="status"
                aria-label={`Tình trạng thuê: ${availability.label}`}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${availabilityClasses[availability.status]}`}
              >
                {availability.label}
              </span>
            </div>
            <button
              onClick={e => {
                e.preventDefault()
                e.stopPropagation()
                const success = toggleFavorite(apt.id, apt.title)
                if (!success) {
                  setShowAuthModal(true)
                }
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 hover:bg-black/60 active:scale-95 transition-all text-white border border-white/10"
              title={favorite ? 'Bỏ lưu' : 'Lưu tin'}
            >
              <svg
                className={`h-4.5 w-4.5 transition-colors ${favorite ? 'fill-danger text-danger' : 'text-white'}`}
                fill={favorite ? 'currentColor' : 'none'}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
              </svg>
            </button>
          </div>
          <span className="relative z-10 font-mono text-[10px] font-bold text-white uppercase drop-shadow-md">
            {apt.category}
          </span>
        </div>

        <h3 className="font-marketing text-lg font-bold text-fg line-clamp-1">
          {apt.title}
        </h3>
        <div className="mt-1 flex items-baseline">
          <span className="text-base font-extrabold text-primary">
            {formatRentPrice(apt.priceNum, apt.price)}
          </span>
        </div>
        <p className="mt-2.5 font-body text-xs text-muted leading-relaxed line-clamp-2 min-h-[36px]">
          {apt.description}
        </p>

        {/* Specs & Location section */}
        <div className="mt-3 pt-3 border-t border-border/60 space-y-2">
          {/* Location */}
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <svg
              className="h-3.5 w-3.5 text-subtle shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
              />
            </svg>
            <span className="truncate">{apt.location}</span>
          </div>

          {/* Specs grid */}
          <div className="flex items-center gap-3 text-xs font-semibold text-fg/80">
            <span className="flex items-center gap-1">
              <svg
                className="h-3.5 w-3.5 text-muted shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 3.75v16.5m0-16.5h16.5m-16.5 0v16.5m16.5-16.5v16.5m0-16.5H3.75m16.5 16.5H3.75m16.5 0V3.75"
                />
              </svg>
              <span>{apt.area}</span>
            </span>
            <span className="h-3 w-px bg-border-strong/40" />
            <span className="flex items-center gap-1">
              <svg
                className="h-3.5 w-3.5 text-muted shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.25 14.15v-2.625c0-1.036-.84-1.875-1.875-1.875H5.625c-1.036 0-1.875.84-1.875 1.875v2.625M3 16.25V5.625C3 4.59 3.84 3.75 4.875 3.75H9.75c1.036 0 1.875.84 1.875 1.875v2.25m3 0V5.625c0-1.036.84-1.875 1.875-1.875h4.875c1.036 0 1.875.84 1.875 1.875V16.25M3 16.25h18M3 16.25v2.25m18-2.25v2.25"
                />
              </svg>
              <span>{apt.rooms}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex">
        <Link href={`/properties/${apt.id}` as Route} className="w-full">
          <Button
            variant="primary"
            className="w-full rounded-lg py-2 text-xs font-semibold transition-all"
          >
            Xem chi tiết
          </Button>
        </Link>
      </div>

      <AuthRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="Yêu cầu đăng nhập"
        description={
          <>
            Vui lòng đăng nhập để lưu căn hộ yêu thích.
            <br />
            <span className="text-xs text-subtle">
              Bạn có thể lưu tin, theo dõi biến động giá và đặt lịch xem nhà sau
              khi đăng nhập.
            </span>
          </>
        }
      />
    </article>
  )
}
