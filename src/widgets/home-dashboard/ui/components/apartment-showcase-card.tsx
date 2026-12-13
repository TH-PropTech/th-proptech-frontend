'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { Route } from 'next'
import { ExternalLink, ShieldCheck, Eye } from 'lucide-react'
import { Button } from '@/shared/ui/button'

export interface ShowcaseApartment {
  id: string | number
  name: string
  district: string
  rooms: number
  rent_price: number
  image_url?: string
  reasons: string[]
  isVerified?: boolean
  hasVr?: boolean
}

interface ApartmentShowcaseCardProps {
  apartment: ShowcaseApartment
  /** Nhãn góc trên trái ảnh (ví dụ "Nổi bật", "Phù hợp với bạn"). */
  badge: React.ReactNode
}

const formatVnd = (num: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num)

/** Card căn hộ dùng chung cho "Căn hộ nổi bật" và "Gợi ý cho bạn" ở trang chủ. */
export function ApartmentShowcaseCard({
  apartment: apt,
  badge,
}: ApartmentShowcaseCardProps): React.ReactElement {
  return (
    <div className="group overflow-hidden rounded-3xl border border-[#E3D8D0] bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:border-[#9F3F2A]/30 flex flex-col justify-between">
      {/* Card Image Area */}
      <div className="relative h-52 w-full bg-[#faf7f2] overflow-hidden">
        {apt.image_url ? (
          <Image
            src={apt.image_url}
            alt={apt.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            unoptimized
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#faf7f2] to-[#e3d8d0]/40 flex items-center justify-center p-4">
            <span className="font-marketing text-base font-bold text-[#8A7968]/80 text-center line-clamp-2">
              {apt.name}
            </span>
          </div>
        )}

        {/* Subtle gradient overlay on image */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

        {/* Badges */}
        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5 z-10">
          {badge}
          {apt.hasVr && (
            <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 font-mono text-[11px] font-bold text-white shadow-sm flex items-center gap-1">
              <Eye className="w-3 h-3 text-emerald-400" />
              VR 360°
            </span>
          )}
        </div>

        {apt.isVerified && (
          <div className="absolute bottom-3 left-3.5 right-3.5 z-10 flex items-center justify-between text-white text-xs">
            <span className="font-semibold drop-shadow-sm flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Đã kiểm duyệt & Xác thực
            </span>
          </div>
        )}
      </div>

      {/* Card Content Area */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-3.5">
        <div className="space-y-1.5">
          <span className="text-[11px] font-mono font-bold tracking-widest text-[#9F3F2A] uppercase block">
            {apt.district} • {apt.rooms} Phòng ngủ
          </span>
          <h3 className="font-display text-base font-bold text-fg group-hover:text-[#9F3F2A] transition-colors line-clamp-1">
            {apt.name}
          </h3>
        </div>

        {/* Feature highlights */}
        {apt.reasons.length > 0 && (
          <div className="border-t border-[#E3D8D0]/60 pt-2.5">
            <ul className="space-y-1">
              {apt.reasons.slice(0, 2).map((reason, index) => (
                <li
                  key={index}
                  className="text-xs text-muted flex items-start gap-1.5 font-body line-clamp-1"
                >
                  <span className="text-[#6B8E4E] font-bold shrink-0">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Pricing & Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-[#E3D8D0]/40">
          <div>
            <span className="block font-body text-[11px] text-[#8A7968]">
              Giá thuê
            </span>
            <span className="font-display text-base sm:text-lg font-bold text-[#9F3F2A]">
              {formatVnd(apt.rent_price)}
              <span className="text-xs text-[#8A7968] font-normal">/tháng</span>
            </span>
          </div>

          <Link href={`/properties/${apt.id}` as Route}>
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-full border-[#9F3F2A] text-[#9F3F2A] hover:bg-[#9F3F2A] hover:text-white transition-colors text-xs font-bold flex items-center gap-1 ml-1 cursor-pointer"
            >
              Chi tiết
              <ExternalLink className="w-3 h-3" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
