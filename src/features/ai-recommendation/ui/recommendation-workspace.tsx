'use client'

import * as React from 'react'
import {
  Bed,
  Building,
  Car,
  Check,
  Dumbbell,
  Info,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
  Wallet,
} from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { useRecommendation } from '../model/use-recommendation'
import { RecommendationCard } from './recommendation-card'
import { ScoringExplainerDialog } from './scoring-explainer-dialog'

/**
 * Trang gợi ý căn hộ theo bố cục engine Python gốc: khảo sát ở cột trái,
 * danh sách kết quả ở cột phải.
 */

const AGE_PRESETS = [
  { label: 'Sinh viên', value: 22 },
  { label: 'Trẻ tuổi', value: 28 },
  { label: 'Quản lý', value: 35 },
  { label: 'Hưu trí', value: 50 },
]

const INCOME_PRESETS = [12, 25, 45, 75, 120].map(m => m * 1_000_000)

const formatVnd = (num: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num)

function ageSegment(age: number): string {
  if (age < 23) return 'Sinh viên / Mới đi làm'
  if (age < 33) return 'Chuyên viên / Gia đình trẻ'
  if (age < 45) return 'Quản lý / Gia đình'
  return 'Trung niên / Hưu trí'
}

function incomeSegment(income: number): string {
  if (income < 15_000_000) return 'Phổ thông'
  if (income < 40_000_000) return 'Trung cấp'
  if (income < 80_000_000) return 'Cao cấp'
  return 'Hạng sang'
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#e3d8d0] bg-white px-4 py-2.5 text-sm text-[#2b211e] outline-none transition-colors focus:border-[#c65a3a] focus:ring-2 focus:ring-[#c65a3a]/15 disabled:opacity-60'

interface RecommendationWorkspaceProps {
  /** API phản hồi yêu cầu đăng nhập; ẩn nút thích/không thích khi là khách. */
  isAuthenticated: boolean
}

export function RecommendationWorkspace({
  isAuthenticated,
}: RecommendationWorkspaceProps): React.ReactElement {
  const {
    survey,
    results,
    isLoading,
    error,
    likedIds,
    hasSubmitted,
    locations,
    locationsLoaded,
    loadLocations,
    updateSurvey,
    clearResults,
    resetSurvey,
    submitSurvey,
    handleFeedback,
  } = useRecommendation()

  React.useEffect(() => {
    if (!locationsLoaded) void loadLocations()
  }, [locationsLoaded, loadLocations])

  const wards = React.useMemo(
    () => locations.find(l => l.city === survey.preferred_city)?.wards ?? [],
    [locations, survey.preferred_city]
  )

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    void submitSurvey()
    // Trên điện thoại, cuộn xuống danh sách kết quả sau khi bấm
    if (window.matchMedia?.('(max-width: 1023px)').matches) {
      document
        .getElementById('recommendation-results')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const area =
    survey.preferred_district || survey.preferred_city || 'khu vực bất kỳ'

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[380px_1fr] lg:gap-8 lg:py-10">
      {/* Cột trái: khảo sát */}
      <form
        onSubmit={onSubmit}
        className="h-fit space-y-6 rounded-2xl border border-[#e3d8d0] bg-[#fffdf9] p-5 shadow-[0_12px_32px_rgba(43,33,30,0.06)] sm:p-6"
      >
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 font-display text-xl font-bold text-[#2b211e]">
            <SlidersHorizontal className="h-5 w-5 text-[#c65a3a]" />
            Thông tin khách hàng
          </h1>
          <p className="text-[13px] text-[#7a6a61]">
            Điền thông tin và nhu cầu để AI tìm căn hộ tối ưu nhất
          </p>
        </div>

        {/* Độ tuổi */}
        <Field label="Độ tuổi" htmlFor="rec-age">
          <div className="relative">
            <input
              id="rec-age"
              type="number"
              min={18}
              max={100}
              value={survey.age}
              onChange={e => updateSurvey({ age: Number(e.target.value) })}
              className={cn(INPUT_CLASS, 'pr-14 font-mono')}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#7a6a61]">
              tuổi
            </span>
          </div>
          <Chips
            options={AGE_PRESETS.map(p => ({
              key: p.value,
              label: `${p.label} (${p.value})`,
              active: survey.age === p.value,
              onClick: () => updateSurvey({ age: p.value }),
            }))}
          />
          <p className="flex items-center gap-1.5 text-xs text-[#7a6a61]">
            <User className="h-3.5 w-3.5" />
            {ageSegment(survey.age)}
          </p>
        </Field>

        {/* Thu nhập */}
        <Field label="Thu nhập hàng tháng" htmlFor="rec-income">
          <div className="relative">
            <input
              id="rec-income"
              type="number"
              min={0}
              step={1_000_000}
              value={survey.income}
              onChange={e => updateSurvey({ income: Number(e.target.value) })}
              className={cn(INPUT_CLASS, 'pr-14 font-mono')}
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#7a6a61]">
              VND
            </span>
          </div>
          <Chips
            options={INCOME_PRESETS.map(v => ({
              key: v,
              label: `${v / 1_000_000} Tr`,
              active: survey.income === v,
              onClick: () => updateSurvey({ income: v }),
            }))}
          />
          <div className="rounded-xl border border-[#e3d8d0] bg-[#f4eee7] px-4 py-3">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#7a6a61]">
              Phân khúc
              <span className="rounded bg-[#f5e3dc] px-2 py-0.5 normal-case tracking-normal text-[#c65a3a]">
                {incomeSegment(survey.income)}
              </span>
            </div>
            <div className="mt-2 flex items-start justify-between gap-3 text-xs">
              <span className="font-semibold uppercase text-[#7a6a61]">
                Thuê tối ưu (15% – 30%)
              </span>
              <span className="text-right font-mono font-semibold text-[#6b8e4e]">
                {formatVnd(survey.income * 0.15)} –<br />
                {formatVnd(survey.income * 0.3)}
              </span>
            </div>
          </div>
        </Field>

        {/* Khu vực */}
        <Field label="Tỉnh/Thành phố" htmlFor="rec-city">
          {locations.length > 0 ? (
            <select
              id="rec-city"
              value={survey.preferred_city}
              onChange={e =>
                updateSurvey({
                  preferred_city: e.target.value,
                  preferred_district: '',
                })
              }
              className={INPUT_CLASS}
            >
              {locations.map(loc => (
                <option key={loc.city} value={loc.city}>
                  {loc.city} ({loc.count} căn)
                </option>
              ))}
            </select>
          ) : (
            <input
              id="rec-city"
              placeholder={
                locationsLoaded
                  ? 'VD: Thành phố Hồ Chí Minh'
                  : 'Đang tải khu vực...'
              }
              value={survey.preferred_city}
              onChange={e => updateSurvey({ preferred_city: e.target.value })}
              className={INPUT_CLASS}
            />
          )}
        </Field>

        <Field label="Phường/Xã" htmlFor="rec-ward">
          <select
            id="rec-ward"
            value={survey.preferred_district}
            onChange={e => updateSurvey({ preferred_district: e.target.value })}
            disabled={wards.length === 0}
            className={INPUT_CLASS}
          >
            <option value="">Bất kỳ phường nào</option>
            {wards.map(w => (
              <option key={w.name} value={w.name}>
                {w.name} ({w.count} căn)
              </option>
            ))}
          </select>
        </Field>

        {/* Thiết kế */}
        <Field label="Thiết kế căn hộ">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#e3d8d0] bg-[#f4eee7] p-1">
            {[1, 2, 3].map(num => (
              <button
                key={num}
                type="button"
                onClick={() => updateSurvey({ rooms: num })}
                aria-pressed={survey.rooms === num}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all',
                  survey.rooms === num
                    ? 'bg-white text-[#c65a3a] shadow-sm'
                    : 'text-[#7a6a61] hover:text-[#2b211e]'
                )}
              >
                <Bed className="h-3.5 w-3.5" />
                {num} PN
              </button>
            ))}
          </div>
        </Field>

        {/* Tiện ích */}
        <Field label="Tiện ích yêu cầu">
          <div className="grid grid-cols-2 gap-3">
            <AmenityToggle
              icon={Dumbbell}
              title="Phòng Gym"
              subtitle="Rèn luyện thể thao"
              active={survey.has_gym}
              onClick={() => updateSurvey({ has_gym: !survey.has_gym })}
            />
            <AmenityToggle
              icon={Car}
              title="Đỗ xe ô tô"
              subtitle="Có bãi đậu an toàn"
              active={survey.has_parking}
              onClick={() => updateSurvey({ has_parking: !survey.has_parking })}
            />
          </div>
        </Field>

        {/* Tóm tắt */}
        <p className="flex gap-2 rounded-r-xl border-l-4 border-[#c65a3a] bg-[#f4eee7] px-4 py-3 text-[13px] leading-relaxed text-[#2b211e]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c65a3a]" />
          <span>
            Gợi ý căn hộ <b>{survey.rooms} PN</b> tại <b>{area}</b>
            {survey.has_gym || survey.has_parking
              ? `, yêu cầu ${[
                  survey.has_gym && 'phòng gym',
                  survey.has_parking && 'bãi đỗ xe',
                ]
                  .filter(Boolean)
                  .join(' và ')}`
              : ''}
            , phù hợp với hồ sơ khách hàng <b>{survey.age} tuổi</b> có thu nhập{' '}
            <b>{formatVnd(survey.income)}</b>.
          </span>
        </p>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#9f3f2a] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#833221] disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isLoading ? 'Đang phân tích...' : 'Đề xuất ngay'}
          </button>
          <button
            type="button"
            onClick={resetSurvey}
            className="flex items-center gap-1.5 rounded-xl border border-[#e3d8d0] bg-white px-4 py-3 text-sm font-semibold text-[#7a6a61] transition-colors hover:border-[#c9b8ae] hover:text-[#2b211e]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </button>
        </div>
      </form>

      {/* Cột phải: kết quả */}
      <section
        id="recommendation-results"
        className="min-w-0 scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#2b211e]">
            <Building className="h-5 w-5 text-[#c65a3a]" />
            Danh sách căn hộ gợi ý
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {hasSubmitted && (
              <span className="text-sm text-[#7a6a61]">
                {results.length} căn hộ
              </span>
            )}
            <ScoringExplainerDialog />
            {hasSubmitted && results.length > 0 && (
              <button
                type="button"
                onClick={clearResults}
                className="flex items-center gap-1 rounded-lg border border-[#e3d8d0] bg-white px-2.5 py-1 text-xs font-semibold text-[#7a6a61] hover:border-[#c9b8ae] hover:text-[#2b211e]"
              >
                <Trash2 className="h-3 w-3" />
                Xóa gợi ý
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4" aria-busy="true">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-[#e3d8d0] bg-[#fffdf9]"
              />
            ))}
          </div>
        ) : !hasSubmitted ? (
          <EmptyState
            icon={Sparkles}
            title="Sẵn sàng phân tích"
            text="Điền thông tin ở khung bên cạnh rồi bấm “Đề xuất ngay”. AI Naive Bayes sẽ chấm điểm từng căn hộ theo tài chính, vị trí, tiện ích và cộng đồng."
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Không tìm thấy căn hộ phù hợp"
            text="Thử tăng thu nhập, chọn “Bất kỳ phường nào” hoặc bỏ bớt tiện ích để nhận thêm gợi ý."
          />
        ) : (
          <div className="space-y-5">
            {results.map((apt, index) => (
              <RecommendationCard
                key={apt.id}
                apt={apt}
                rank={index + 1}
                feedback={likedIds[apt.id]}
                canFeedback={isAuthenticated}
                onFeedback={type => handleFeedback(apt.id, type)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor?: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="space-y-2.5">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-[#2b211e]"
      >
        {label}
      </label>
      {children}
    </div>
  )
}

function Chips({
  options,
}: {
  options: {
    key: React.Key
    label: string
    active: boolean
    onClick: () => void
  }[]
}): React.ReactElement {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(o => (
        <button
          key={o.key}
          type="button"
          onClick={o.onClick}
          aria-pressed={o.active}
          className={cn(
            'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
            o.active
              ? 'border-[#c65a3a] bg-[#f5e3dc] text-[#c65a3a]'
              : 'border-[#e3d8d0] bg-white text-[#7a6a61] hover:border-[#c9b8ae]'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function AmenityToggle({
  icon: Icon,
  title,
  subtitle,
  active,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  subtitle: string
  active: boolean
  onClick: () => void
}): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'relative space-y-2 rounded-xl border p-3 text-left transition-all',
        active
          ? 'border-2 border-[#c65a3a] bg-[#f5e3dc]/60'
          : 'border-[#e3d8d0] bg-white hover:border-[#c9b8ae]'
      )}
    >
      <span
        className={cn(
          'flex h-7 w-7 items-center justify-center rounded-full',
          active ? 'bg-[#c65a3a] text-white' : 'bg-[#f4eee7] text-[#7a6a61]'
        )}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="block text-sm font-semibold text-[#2b211e]">
        {title}
      </span>
      <span className="block text-[11px] text-[#7a6a61]">{subtitle}</span>
      {active && (
        <Check className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#c65a3a]" />
      )}
    </button>
  )
}

function EmptyState({
  icon: Icon,
  title,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  text: string
}): React.ReactElement {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#e3d8d0] bg-[#fffdf9] px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5e3dc] text-[#c65a3a]">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="font-display text-base font-bold text-[#2b211e]">
        {title}
      </h3>
      <p className="max-w-md text-sm leading-relaxed text-[#7a6a61]">{text}</p>
    </div>
  )
}
