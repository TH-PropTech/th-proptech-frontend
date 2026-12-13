import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import {
  Bed,
  Brain,
  Car,
  Check,
  Dumbbell,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { RecommendationResult } from '../model/types'

/**
 * Card kết quả gợi ý, port từ giao diện gốc của engine Python
 * (python/building-recommendation/templates/index.html): banner TOP 1,
 * badge "% Hợp", ô thông số, khối AI Decision Breakdown (XAI), chip lý do.
 */

interface RecommendationCardProps {
  apt: RecommendationResult
  rank: number
  feedback?: 'like' | 'dislike' | undefined
  canFeedback: boolean
  onFeedback: (type: 'like' | 'dislike') => void
  onOpenDetail: () => void
}

const formatVnd = (num: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num)

/** Màu badge theo ngưỡng của bản Python: ≥80 xanh lá, ≥60 xanh dương, ≥40 cam, còn lại đỏ. */
function matchStyle(score: number): { badge: string; dot: string } {
  if (score >= 80) {
    return {
      badge: 'bg-[#10b981]/[0.08] text-[#10b981] border-[#10b981]/20',
      dot: 'bg-[#10b981]',
    }
  }
  if (score >= 60) {
    return {
      badge: 'bg-[#3b82f6]/[0.08] text-[#3b82f6] border-[#3b82f6]/20',
      dot: 'bg-[#3b82f6]',
    }
  }
  if (score >= 40) {
    return {
      badge: 'bg-[#f59e0b]/[0.08] text-[#f59e0b] border-[#f59e0b]/20',
      dot: 'bg-[#f59e0b]',
    }
  }
  return {
    badge: 'bg-[#ef4444]/[0.08] text-[#ef4444] border-[#ef4444]/20',
    dot: 'bg-[#ef4444]',
  }
}

/** Chọn icon cho chip lý do theo nội dung, giống bản Python. */
function reasonIcon(reason: string): LucideIcon {
  const r = reason.toLowerCase()
  if (/ngân sách|thu nhập|tối đa|giá thuê|chiếm|chi phí/.test(r)) return Wallet
  if (/quận|phường|giáp ranh|đúng|khu vực|nằm tại|tỉnh\/thành/.test(r))
    return MapPin
  if (/pn\b/.test(r)) return Bed
  if (/gym|sức khỏe/.test(r)) return Dumbbell
  if (/đỗ xe/.test(r)) return Car
  if (/tuổi|cộng đồng/.test(r)) return Users
  if (/xu hướng|ưa chuộng/.test(r)) return Sparkles
  return Check
}

const XAI_ROWS: Array<{
  key: keyof RecommendationResult['contributions']
  label: string
  color: string
}> = [
  { key: 'location', label: 'Độ khớp Vị trí', color: '#10b981' },
  { key: 'finance', label: 'Độ khớp Tài chính', color: '#3b82f6' },
  { key: 'amenities', label: 'Độ khớp Tiện ích', color: '#f59e0b' },
  { key: 'demographics', label: 'Độ khớp Cộng đồng', color: '#6366f1' },
]

export function RecommendationCard({
  apt,
  rank,
  feedback,
  canFeedback,
  onFeedback,
  onOpenDetail,
}: RecommendationCardProps): React.ReactElement {
  const isTop1 = rank === 1
  const style = matchStyle(apt.match_score)

  return (
    <article
      className={cn(
        'relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-[#fffdf9] p-4 shadow-[0_1px_2px_rgba(43,33,30,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(43,33,30,0.08)] sm:p-5',
        isTop1
          ? 'border-2 border-[#c65a3a] shadow-[0_16px_40px_rgba(139,92,26,0.12)]'
          : 'border-[#e3d8d0] hover:border-[#c9b8ae]'
      )}
    >
      {isTop1 && (
        <div className="absolute left-0 top-0 z-10 flex items-center gap-1 rounded-br-lg bg-gradient-to-br from-[#c65a3a] to-[#9f3f2a] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
          <Trophy className="h-3 w-3" />
          Top 1 Recommendation
        </div>
      )}

      {/* Header: tên, vị trí, độ hợp, phản hồi */}
      <div
        className={cn(
          'flex items-start justify-between gap-4',
          isTop1 && 'mt-3.5'
        )}
      >
        <div className="min-w-0 space-y-1">
          <h3 className="font-display text-lg font-bold leading-snug text-[#2b211e] sm:text-xl">
            {apt.name}
          </h3>
          <p className="flex items-center gap-1 text-[13px] text-[#7a6a61]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{apt.district}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div
            className={cn(
              'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold',
              style.badge
            )}
          >
            <span className={cn('h-2.5 w-2.5 rounded-full', style.dot)} />
            {apt.match_score}% Hợp
          </div>
          {canFeedback && (
            <div className="flex gap-1.5">
              <button
                type="button"
                aria-label="Thích gợi ý này"
                onClick={() => onFeedback('like')}
                disabled={feedback !== undefined}
                className={cn(
                  'flex h-[26px] w-[26px] items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed',
                  feedback === 'like'
                    ? 'border-[#c65a3a] bg-[#f5e3dc] text-[#c65a3a]'
                    : 'border-[#e3d8d0] bg-[#fffdf9] text-[#7a6a61] hover:border-[#c9b8ae]',
                  feedback === 'dislike' && 'opacity-40'
                )}
              >
                <ThumbsUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                aria-label="Không thích"
                onClick={() => onFeedback('dislike')}
                disabled={feedback !== undefined}
                className={cn(
                  'flex h-[26px] w-[26px] items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed',
                  feedback === 'dislike'
                    ? 'border-[#ef4444] bg-[#ef4444]/10 text-[#ef4444]'
                    : 'border-[#e3d8d0] bg-[#fffdf9] text-[#7a6a61] hover:border-[#c9b8ae]',
                  feedback === 'like' && 'opacity-40'
                )}
              >
                <ThumbsDown className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Thông số chính */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl border border-dashed border-[#e3d8d0] bg-[#faf7f2] px-4 py-3 sm:flex sm:flex-wrap">
        <Detail label="Giá thuê / tháng">
          <span className="font-mono text-base text-[#c65a3a]">
            {formatVnd(apt.rent_price)}
          </span>
        </Detail>
        <Detail label="Thiết kế">{apt.rooms} phòng ngủ</Detail>
        <Detail label="Phòng Gym">{apt.has_gym ? 'Có' : 'Không'}</Detail>
        <Detail label="Đỗ xe ô tô">{apt.has_parking ? 'Có' : 'Không'}</Detail>
      </div>

      {/* AI Decision Breakdown (XAI) */}
      <div className="rounded-lg border border-[#e3d8d0] bg-[#fffdf9] p-3">
        <div className="mb-0.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#7a6a61]">
            <Brain className="h-3 w-3 text-[#c65a3a]" />
            AI Decision Breakdown (XAI)
          </span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-[#f5e3dc] px-1.5 py-0.5 text-[10px] font-semibold text-[#c65a3a]">
            <ShieldCheck className="h-2.5 w-2.5" />
            Độ tin cậy: {apt.confidence}
          </span>
        </div>
        <p className="mb-2.5 text-[10px] font-medium text-[#7a6a61]">
          Mức độ đáp ứng (Độ khớp) chi tiết theo từng yếu tố
        </p>
        <div className="flex flex-col gap-1.5">
          {XAI_ROWS.map(row => {
            const value = Math.max(
              0,
              Math.min(100, Math.round(apt.contributions[row.key]))
            )
            return (
              <div
                key={row.key}
                className="grid grid-cols-[122px_1fr_36px] items-center gap-2"
              >
                <span className="whitespace-nowrap text-[11px] font-semibold text-[#7a6a61]">
                  {row.label}
                </span>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#e3d8d0]">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${value}%`, backgroundColor: row.color }}
                  />
                </div>
                <span
                  className="text-right text-[11px] font-bold"
                  style={{ color: row.color }}
                >
                  {value}%
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Lý do đề xuất + xem chi tiết */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {apt.reasons.map((reason, i) => {
            const Icon = reasonIcon(reason)
            return (
              <span
                key={i}
                className="flex items-center gap-1.5 rounded-lg border border-[#e3d8d0]/40 bg-[#f4eee7] px-3 py-1.5 text-xs font-medium text-[#2b211e]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#c65a3a]" />
                {reason}
              </span>
            )
          })}
        </div>
        <Link
          href={`/properties/${apt.id}` as Route}
          onClick={onOpenDetail}
          className="flex shrink-0 items-center justify-center gap-1 self-end rounded-full border border-[#9f3f2a] px-4 py-1.5 text-xs font-bold text-[#9f3f2a] transition-colors hover:bg-[#9f3f2a] hover:text-white"
        >
          Xem chi tiết
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </article>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7a6a61]">
        {label}
      </span>
      <span className="text-[15px] font-semibold text-[#2b211e]">
        {children}
      </span>
    </div>
  )
}
