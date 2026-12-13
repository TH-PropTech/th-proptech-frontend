'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Switch } from '@/shared/ui/switch'
import { OptionSelect, type SelectOption } from '@/shared/ui/option-select'
import { cn } from '@/shared/lib/utils'
import { useRentalNeeds } from '../model/use-rental-needs'

export const RENTAL_BUDGET_MIN = 500_000
export const RENTAL_BUDGET_MAX = 500_000_000
const BUDGET_PRESETS = [3_000_000, 5_000_000, 8_000_000, 12_000_000, 20_000_000]
const BEDROOM_OPTIONS = [1, 2, 3, 4, 5]
/** Anchor của section "Gợi ý cho bạn" trên trang chủ. */
export const PERSONAL_RECOMMENDATIONS_ANCHOR = 'goi-y-cho-ban'

const formatVnd = (value: number): string =>
  new Intl.NumberFormat('vi-VN').format(value)

const formatMillions = (value: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(value / 1_000_000)} Tr`

const formatSavedAt = (iso: string): string =>
  new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso))

function budgetError(value: number): string | null {
  if (!Number.isInteger(value) || value < RENTAL_BUDGET_MIN) {
    return `Ngân sách tối thiểu ${formatVnd(RENTAL_BUDGET_MIN)} đ`
  }
  if (value > RENTAL_BUDGET_MAX) {
    return `Ngân sách tối đa ${formatVnd(RENTAL_BUDGET_MAX)} đ`
  }
  return null
}

/** Form nhu cầu thuê nhà trong hồ sơ: lưu lần mới sẽ ghi đè bản cũ. */
export function RentalNeedsForm(): React.ReactElement {
  const {
    form,
    setField,
    locations,
    wards,
    savedAt,
    isLoading,
    isSaving,
    saveError,
    justSaved,
    save,
  } = useRentalNeeds()

  const cityOptions = React.useMemo<SelectOption[]>(() => {
    const options = locations.map(l => ({
      value: l.city,
      label: `${l.city} (${l.count} căn)`,
    }))
    // Tỉnh/Thành đã lưu có thể tạm hết căn trống: vẫn giữ để không mất lựa chọn
    if (form.city && !locations.some(l => l.city === form.city)) {
      options.unshift({ value: form.city, label: form.city })
    }
    return options
  }, [locations, form.city])

  const wardOptions = React.useMemo<SelectOption[]>(() => {
    const options = wards.map(w => ({
      value: w.name,
      label: `${w.name} (${w.count} căn)`,
    }))
    if (form.ward && !wards.some(w => w.name === form.ward)) {
      options.unshift({ value: form.ward, label: form.ward })
    }
    return options
  }, [wards, form.ward])

  const budgetMessage = budgetError(form.monthlyBudget)
  const canSave = !budgetMessage && form.city.trim() !== '' && !isSaving

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải nhu cầu thuê
        nhà...
      </div>
    )
  }

  return (
    <form
      className="space-y-6"
      onSubmit={event => {
        event.preventDefault()
        if (canSave) void save()
      }}
      aria-label="Nhu cầu thuê nhà"
    >
      <div className="space-y-2">
        <Input
          id="rental-budget"
          label="Ngân sách thuê mỗi tháng (VND)"
          inputMode="numeric"
          value={form.monthlyBudget ? String(form.monthlyBudget) : ''}
          onChange={event => {
            const digits = event.target.value.replace(/\D/g, '')
            setField('monthlyBudget', digits ? Number(digits) : 0)
          }}
          {...(budgetMessage ? { error: budgetMessage } : {})}
        />
        {!budgetMessage && (
          <p className="text-xs text-muted">
            {formatVnd(form.monthlyBudget)} đ/tháng
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {BUDGET_PRESETS.map(value => (
            <button
              key={value}
              type="button"
              onClick={() => setField('monthlyBudget', value)}
              aria-pressed={form.monthlyBudget === value}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                form.monthlyBudget === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border text-fg hover:border-primary'
              )}
            >
              {formatMillions(value)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <OptionSelect
          id="rental-city"
          label="Tỉnh/Thành phố"
          value={form.city}
          onChange={value => setField('city', value)}
          options={cityOptions}
          placeholder="Chọn Tỉnh/Thành phố"
        />
        <OptionSelect
          id="rental-ward"
          label="Phường/Xã"
          value={form.ward}
          onChange={value => setField('ward', value)}
          options={wardOptions}
          allLabel="Bất kỳ phường nào"
          disabled={!form.city}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-fg sm:text-sm">
          Số phòng ngủ
        </legend>
        <div className="flex flex-wrap gap-2">
          {BEDROOM_OPTIONS.map(value => (
            <button
              key={value}
              type="button"
              onClick={() => setField('bedrooms', value)}
              aria-pressed={form.bedrooms === value}
              className={cn(
                'h-9 min-w-12 rounded-lg border px-3 text-sm font-medium transition-colors',
                form.bedrooms === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border text-fg hover:border-primary'
              )}
            >
              {value === 5 ? '5+' : value}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label
          htmlFor="rental-parking"
          className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-sm text-fg"
        >
          Cần chỗ đỗ xe
          <Switch
            id="rental-parking"
            checked={form.needsParking}
            onCheckedChange={checked => setField('needsParking', checked)}
          />
        </label>
        <label
          htmlFor="rental-gym"
          className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-sm text-fg"
        >
          Cần phòng gym
          <Switch
            id="rental-gym"
            checked={form.needsGym}
            onCheckedChange={checked => setField('needsGym', checked)}
          />
        </label>
      </div>

      {saveError && (
        <p role="alert" className="text-sm text-danger">
          {saveError}
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          {savedAt
            ? `Cập nhật lần cuối: ${formatSavedAt(savedAt)}`
            : 'Lưu nhu cầu để nhận gợi ý căn hộ phù hợp trên trang chủ.'}
        </p>
        <div className="flex items-center gap-3">
          {justSaved && (
            <span
              role="status"
              className="flex items-center gap-1.5 text-sm text-success"
            >
              <CheckCircle2 className="h-4 w-4" /> Đã lưu.{' '}
              <Link
                href={`/#${PERSONAL_RECOMMENDATIONS_ANCHOR}` as Route}
                className="font-semibold underline"
              >
                Xem gợi ý
              </Link>
            </span>
          )}
          <Button type="submit" disabled={!canSave}>
            {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            Lưu nhu cầu
          </Button>
        </div>
      </div>
    </form>
  )
}
