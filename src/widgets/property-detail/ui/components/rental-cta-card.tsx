'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { FileText } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import {
  formatRentPrice,
  type RentalAvailabilityPresentation,
} from '@/entities/properties'

export interface RentalCtaCardProps {
  propertyId: string
  priceNum?: number
  priceText?: string
  availability: RentalAvailabilityPresentation
}

export function RentalCtaCard({
  propertyId,
  priceNum,
  priceText,
  availability,
}: RentalCtaCardProps) {
  const formattedPrice = formatRentPrice(priceNum, priceText)
  const isAllowed = availability.isApplicationAllowed

  return (
    <>
      {/* Desktop Sticky Card */}
      <aside
        data-testid="rental-cta-card"
        aria-label="Đăng ký thuê căn hộ"
        className="hidden lg:block lg:sticky lg:top-4 z-20 rounded-3xl border border-border bg-white p-5 shadow-sm space-y-4"
      >
        <div className="space-y-1 text-left">
          <span className="text-xs font-semibold text-muted uppercase tracking-wider">
            Giá thuê tham khảo
          </span>
          <div className="text-2xl font-bold text-primary font-marketing">
            {formattedPrice}
          </div>
        </div>

        {isAllowed ? (
          <Button
            asChild
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-primary text-white shadow-sm hover:bg-primary-hover py-3 text-sm font-semibold transition-colors"
          >
            <Link href={`/properties/${propertyId}/apply` as Route}>
              <FileText aria-hidden="true" className="h-4 w-4" />
              <span>Đăng ký thuê</span>
            </Link>
          </Button>
        ) : (
          <div className="space-y-2">
            <Button
              type="button"
              disabled
              data-testid="rental-application-unavailable"
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-surface-muted text-muted shadow-sm py-3 text-sm font-semibold cursor-not-allowed"
            >
              <FileText aria-hidden="true" className="h-4 w-4" />
              <span>Chưa nhận hồ sơ</span>
            </Button>
            {availability.label ? (
              <p className="text-center text-xs text-muted font-medium">
                {availability.label}
              </p>
            ) : null}
          </div>
        )}
      </aside>

      {/* Mobile Sticky Bottom Bar */}
      <div
        data-testid="rental-cta-bottom-bar"
        role="region"
        aria-label="Thanh đăng ký thuê"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 backdrop-blur-md px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] shadow-lg"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0 flex-1 text-left">
            <span className="block text-[11px] font-semibold text-muted uppercase tracking-wider">
              Giá thuê
            </span>
            <span className="block truncate text-base font-bold text-primary font-marketing">
              {formattedPrice}
            </span>
            {!isAllowed && availability.label ? (
              <span className="block truncate text-[11px] text-muted">
                {availability.label}
              </span>
            ) : null}
          </div>

          <div className="shrink-0">
            {isAllowed ? (
              <Button
                asChild
                className="flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-white shadow-sm hover:bg-primary-hover active:scale-[0.98]"
              >
                <Link href={`/properties/${propertyId}/apply` as Route}>
                  <FileText aria-hidden="true" className="h-4 w-4" />
                  <span>Đăng ký thuê</span>
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                disabled
                data-testid="rental-application-unavailable"
                className="flex min-h-11 items-center gap-2 rounded-2xl bg-surface-muted px-5 text-sm font-semibold text-muted shadow-sm cursor-not-allowed"
              >
                <FileText aria-hidden="true" className="h-4 w-4" />
                <span>Chưa nhận hồ sơ</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
