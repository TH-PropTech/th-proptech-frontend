'use client'

import * as React from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { ApartmentFormValues } from '../model/types'
import type { RentalPackagePostingSchemaType } from '../model/apartment-posting-schema'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { CalendarDays, CircleDollarSign, Info, ShieldCheck } from 'lucide-react'
import { LeaseTermsFields, type LeaseTermsPatch } from './lease-terms-fields'
import { VndInput } from './vnd-input'
import { LandlordCommissionDialog } from '@/features/platform-fees/ui/landlord-commission-dialog'
import {
  fixedDepositError,
  fixedDepositWarning,
  formatVndAmount,
  millionsToVnd,
  packageRentWarning,
  rentError,
  rentWarning,
} from '../model/rent-limits'

export interface RentalPackagesConfigSectionProps {
  form: UseFormReturn<ApartmentFormValues, unknown, ApartmentFormValues>
}

const MOVE_OUT_MIN_DAYS = 1
const MOVE_OUT_MAX_DAYS = 15
const MOVE_OUT_DEFAULT_DAYS = 3

const SUPPORTED_DURATIONS: Array<{
  duration: 3 | 6 | 12 | 24
  label: string
  recommendedBadge?: string
}> = [
  {
    duration: 12,
    label: '12 tháng (Hợp đồng năm)',
    recommendedBadge: 'Phổ biến nhất',
  },
  { duration: 6, label: '6 tháng (Nửa năm)', recommendedBadge: 'Linh hoạt' },
  {
    duration: 3,
    label: '3 tháng (Ngắn hạn)',
    recommendedBadge: 'Khách công tác',
  },
  { duration: 24, label: '24 tháng (Dài hạn 2 năm)' },
]

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount)
}

export function RentalPackagesConfigSection({
  form,
}: RentalPackagesConfigSectionProps): React.ReactElement {
  const { watch, setValue } = form
  const currentPackages = (watch('rentalPackages') ||
    []) as RentalPackagePostingSchemaType[]
  const basePriceMonthly = watch('priceMonthly') || 0

  const activeCommissionPackages = currentPackages
    .filter(p => p.status === 'active')
    .map(p => ({
      durationMonths: p.durationMonths,
      monthlyRent: p.monthlyRent,
    }))

  const handleToggleDuration = (
    duration: 3 | 6 | 12 | 24,
    checked: boolean
  ) => {
    if (checked) {
      // Add or activate package
      const existing = currentPackages.find(p => p.durationMonths === duration)
      if (existing) {
        setValue(
          'rentalPackages',
          currentPackages.map(p =>
            p.durationMonths === duration ? { ...p, status: 'active' } : p
          ),
          { shouldValidate: true }
        )
      } else {
        const defaultRent =
          basePriceMonthly > 0
            ? Math.round(basePriceMonthly * 1_000_000)
            : 10_000_000
        const newPackage: RentalPackagePostingSchemaType = {
          packageId: `pkg-${duration}m`,
          version: 1,
          durationMonths: duration,
          monthlyRent: defaultRent,
          depositPolicy: {
            type: 'MONTHS_OF_RENT',
            months: 1,
          },
          status: 'active',
        }
        setValue('rentalPackages', [...currentPackages, newPackage], {
          shouldValidate: true,
        })
      }
    } else {
      // Deactivate or remove package
      setValue(
        'rentalPackages',
        currentPackages.filter(p => p.durationMonths !== duration),
        { shouldValidate: true }
      )
    }
  }

  const handleUpdatePrice = (duration: number, rentVnd: number) => {
    setValue(
      'rentalPackages',
      currentPackages.map(p =>
        p.durationMonths === duration ? { ...p, monthlyRent: rentVnd } : p
      ),
      { shouldValidate: true }
    )
  }

  const handleUpdateDepositPolicy = (
    duration: number,
    policyType: 'MONTHS_OF_RENT' | 'FIXED_AMOUNT',
    val: number
  ) => {
    setValue(
      'rentalPackages',
      currentPackages.map(p => {
        if (p.durationMonths !== duration) return p
        if (policyType === 'MONTHS_OF_RENT') {
          return {
            ...p,
            depositPolicy: {
              type: 'MONTHS_OF_RENT',
              months: Math.max(1, Math.round(val)),
            },
          }
        }
        return {
          ...p,
          depositPolicy: {
            type: 'FIXED_AMOUNT',
            amount: Math.max(1, Math.round(val)),
          },
        }
      }),
      { shouldValidate: true }
    )
  }

  const handleToggleSettlementPolicy = (
    duration: number,
    enabled: boolean
  ): void => {
    setValue(
      'rentalPackages',
      currentPackages.map(pkg =>
        pkg.durationMonths !== duration
          ? pkg
          : {
              ...pkg,
              settlementPolicy: enabled
                ? {
                    holdingDeposit: {
                      type: 'PERCENT_OF_SECURITY',
                      percent: 30,
                    },
                    allowedPaymentCycles: [1],
                    defaultPaymentCycle: 1,
                    firstPaymentDueOffsetDays: 3,
                  }
                : undefined,
            }
      ),
      { shouldValidate: true }
    )
  }

  const updateSettlementPolicy = (
    duration: number,
    update: (
      policy: NonNullable<RentalPackagePostingSchemaType['settlementPolicy']>
    ) => NonNullable<RentalPackagePostingSchemaType['settlementPolicy']>
  ): void => {
    setValue(
      'rentalPackages',
      currentPackages.map(pkg => {
        if (pkg.durationMonths !== duration || !pkg.settlementPolicy) return pkg
        return { ...pkg, settlementPolicy: update(pkg.settlementPolicy) }
      }),
      { shouldValidate: true }
    )
  }

  const handleMoveOutDaysChange = (duration: number, raw: string): void => {
    const responseDays = Math.min(
      MOVE_OUT_MAX_DAYS,
      Math.max(MOVE_OUT_MIN_DAYS, Math.round(Number(raw)) || MOVE_OUT_MIN_DAYS)
    )
    setValue(
      'rentalPackages',
      currentPackages.map(pkg =>
        pkg.durationMonths !== duration
          ? pkg
          : { ...pkg, moveOutPolicy: { responseDays } }
      ),
      { shouldValidate: true }
    )
  }

  const handleLeaseTermsChange = (
    duration: number,
    patch: LeaseTermsPatch
  ): void => {
    setValue(
      'rentalPackages',
      currentPackages.map(pkg =>
        pkg.durationMonths !== duration ? pkg : { ...pkg, ...patch }
      ),
      { shouldValidate: true }
    )
  }

  return (
    <div
      className="space-y-4 rounded-xl border border-border bg-surface p-5"
      data-testid="rental-packages-config-section"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-primary font-semibold text-sm">
            <CalendarDays className="h-4 w-4" />
            <span>Gói thuê linh hoạt & Chính sách cọc (Tùy chọn)</span>
          </div>
          <p className="text-xs text-muted mt-1">
            Chủ động thiết lập các gói thời hạn (3, 6, 12, 24 tháng) để tiếp cận
            nhiều đối tượng khách thuê hơn.
          </p>
          <p className="text-xs text-muted mt-1">
            Luồng thuê: ký hợp đồng số trước, sau đó khách đặt cọc.
          </p>
          <p
            className="text-xs text-muted mt-1"
            data-testid="package-change-scope-note"
          >
            Nội dung gói được chốt vào hợp đồng ngay khi khách nộp hồ sơ. Căn
            chưa có đơn thuê: hợp đồng mới lấy theo nội dung đã cập nhật. Căn đã
            có đơn thuê: thay đổi chỉ áp dụng cho các đơn thuê sau, hợp đồng của
            đơn đã tạo giữ nguyên. Chủ nhà cần sửa thì nhân viên là người cập
            nhật.
          </p>
        </div>
        <LandlordCommissionDialog
          packages={activeCommissionPackages}
          disabled={activeCommissionPackages.length === 0}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SUPPORTED_DURATIONS.map(({ duration, label, recommendedBadge }) => {
          const pkg = currentPackages.find(
            p => p.durationMonths === duration && p.status === 'active'
          )
          const isEnabled = Boolean(pkg)

          const depositDisplay = (() => {
            if (!pkg) return null
            if (pkg.depositPolicy.type === 'MONTHS_OF_RENT') {
              const depositVnd = pkg.monthlyRent * pkg.depositPolicy.months
              return `${formatVnd(depositVnd)} ₫ (${pkg.depositPolicy.months} tháng)`
            }
            return `${formatVnd(pkg.depositPolicy.amount)} ₫ (Cố định)`
          })()

          // Hard limits are errors; unusual-but-possible values are only a nudge to double-check.
          const rentProblem = pkg ? rentError(pkg.monthlyRent) : null
          const rentNote =
            pkg && !rentProblem
              ? (rentWarning(pkg.monthlyRent) ??
                packageRentWarning(
                  pkg.monthlyRent,
                  millionsToVnd(basePriceMonthly)
                ))
              : null
          const fixedDeposit =
            pkg && pkg.depositPolicy.type === 'FIXED_AMOUNT'
              ? pkg.depositPolicy.amount
              : null
          const depositProblem =
            pkg && fixedDeposit !== null
              ? fixedDepositError(fixedDeposit, pkg.monthlyRent)
              : null
          const depositNote =
            pkg && fixedDeposit !== null && !depositProblem
              ? fixedDepositWarning(fixedDeposit, pkg.monthlyRent)
              : null

          return (
            <div
              key={duration}
              data-testid={`package-card-${duration}`}
              className={`rounded-lg border p-4 transition-all ${
                isEnabled
                  ? 'border-primary/50 bg-primary-soft/10 shadow-sm'
                  : 'border-border/80 bg-surface-muted/30 hover:border-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`toggle-duration-${duration}`}
                    checked={isEnabled}
                    onCheckedChange={checked =>
                      handleToggleDuration(duration, Boolean(checked))
                    }
                    data-testid={`toggle-duration-${duration}`}
                  />
                  <Label
                    htmlFor={`toggle-duration-${duration}`}
                    className="text-xs font-bold text-fg cursor-pointer"
                  >
                    {label}
                  </Label>
                </div>
                {recommendedBadge && (
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {recommendedBadge}
                  </span>
                )}
              </div>

              {!isEnabled && (
                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  Bật gói này để đặt giá thuê và chính sách cọc riêng cho thời
                  hạn {duration} tháng.
                </p>
              )}

              {isEnabled && pkg && (
                <div className="mt-3 space-y-3 border-t border-border/50 pt-3">
                  <div className="space-y-1">
                    <Label
                      htmlFor={`price-input-${duration}`}
                      className="text-[11px] text-muted flex items-center gap-1"
                    >
                      <CircleDollarSign className="h-3 w-3 text-primary" />
                      Giá thuê (VNĐ/tháng) *
                    </Label>
                    <VndInput
                      id={`price-input-${duration}`}
                      valueVnd={pkg.monthlyRent}
                      onValueChange={vnd => handleUpdatePrice(duration, vnd)}
                      className="h-8 text-xs bg-surface"
                      data-testid={`price-input-${duration}`}
                    />
                    <p
                      data-testid={`price-preview-${duration}`}
                      className="text-[11px] text-muted"
                    >
                      = {formatVndAmount(pkg.monthlyRent)}/tháng
                    </p>
                    {rentProblem ? (
                      <p role="alert" className="text-[11px] text-destructive">
                        {rentProblem}
                      </p>
                    ) : rentNote ? (
                      <p className="text-[11px] text-amber-700">{rentNote}</p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`deposit-type-${duration}`}
                        className="text-[11px] text-muted"
                      >
                        Kiểu tiền cọc
                      </Label>
                      <Select
                        value={pkg.depositPolicy.type}
                        onValueChange={val =>
                          handleUpdateDepositPolicy(
                            duration,
                            val as 'MONTHS_OF_RENT' | 'FIXED_AMOUNT',
                            val === 'MONTHS_OF_RENT' ? 1 : pkg.monthlyRent
                          )
                        }
                      >
                        <SelectTrigger
                          id={`deposit-type-${duration}`}
                          className="h-8 text-[11px] bg-surface"
                          data-testid={`deposit-type-${duration}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            value="MONTHS_OF_RENT"
                            className="text-xs"
                          >
                            Theo tháng tiền nhà
                          </SelectItem>
                          <SelectItem value="FIXED_AMOUNT" className="text-xs">
                            Số tiền cố định
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor={`deposit-val-${duration}`}
                        className="text-[11px] text-muted"
                      >
                        {pkg.depositPolicy.type === 'MONTHS_OF_RENT'
                          ? 'Số tháng cọc'
                          : 'Tiền cọc (VNĐ)'}
                      </Label>
                      {pkg.depositPolicy.type === 'MONTHS_OF_RENT' ? (
                        <Input
                          id={`deposit-val-${duration}`}
                          type="number"
                          min="1"
                          step="1"
                          value={pkg.depositPolicy.months}
                          onChange={e =>
                            handleUpdateDepositPolicy(
                              duration,
                              'MONTHS_OF_RENT',
                              parseFloat(e.target.value) || 1
                            )
                          }
                          className="h-8 text-xs bg-surface"
                          data-testid={`deposit-val-${duration}`}
                        />
                      ) : (
                        <VndInput
                          id={`deposit-val-${duration}`}
                          valueVnd={pkg.depositPolicy.amount}
                          onValueChange={vnd =>
                            handleUpdateDepositPolicy(
                              duration,
                              'FIXED_AMOUNT',
                              vnd
                            )
                          }
                          className="h-8 text-xs bg-surface"
                          data-testid={`deposit-val-${duration}`}
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-muted">
                    <ShieldCheck className="h-3 w-3 text-success shrink-0" />
                    <span>
                      Cọc ước tính:{' '}
                      <strong className="text-fg">{depositDisplay}</strong>
                    </span>
                  </div>
                  {depositProblem ? (
                    <p role="alert" className="text-[11px] text-destructive">
                      {depositProblem}
                    </p>
                  ) : depositNote ? (
                    <p className="text-[11px] text-amber-700">{depositNote}</p>
                  ) : null}

                  <section
                    className="space-y-2 rounded-lg border border-border/70 bg-surface-muted/30 p-3"
                    data-testid={`settlement-policy-${duration}`}
                  >
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-fg">
                      <Checkbox
                        checked={Boolean(pkg.settlementPolicy)}
                        onCheckedChange={checked =>
                          handleToggleSettlementPolicy(
                            duration,
                            checked === true
                          )
                        }
                      />
                      Quyết toán nhận nhà
                    </label>
                    {pkg.settlementPolicy ? (
                      <div className="space-y-2 pl-6">
                        <label className="block space-y-1 text-[11px] text-muted">
                          Cọc giữ chỗ (% cọc bảo đảm)
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            value={
                              pkg.settlementPolicy.holdingDeposit?.type ===
                              'PERCENT_OF_SECURITY'
                                ? pkg.settlementPolicy.holdingDeposit.percent
                                : 30
                            }
                            onChange={event =>
                              updateSettlementPolicy(duration, policy => ({
                                ...policy,
                                holdingDeposit: {
                                  type: 'PERCENT_OF_SECURITY',
                                  percent: Number(event.target.value) || 1,
                                },
                              }))
                            }
                            className="h-8 text-xs bg-surface"
                          />
                        </label>
                        <p className="text-[10px] text-muted">
                          Kỳ đầu: {formatVnd(pkg.monthlyRent)} ₫ thuê + bù cọc
                          được tính khi gửi hồ sơ.
                        </p>
                      </div>
                    ) : null}
                  </section>

                  <section
                    className="space-y-2 rounded-lg border border-border/70 bg-surface-muted/30 p-3"
                    data-testid={`move-out-policy-${duration}`}
                  >
                    <label className="block space-y-1 text-[11px] font-semibold text-fg">
                      Số ngày khách có để phản hồi khi trả nhà
                      <Input
                        type="number"
                        min={MOVE_OUT_MIN_DAYS}
                        max={MOVE_OUT_MAX_DAYS}
                        step={1}
                        data-testid={`move-out-response-days-${duration}`}
                        value={
                          pkg.moveOutPolicy?.responseDays ??
                          MOVE_OUT_DEFAULT_DAYS
                        }
                        onChange={event =>
                          handleMoveOutDaysChange(duration, event.target.value)
                        }
                        className="h-8 text-xs bg-surface"
                      />
                    </label>
                    <p className="text-[10px] text-muted">
                      Khi khách trả nhà, bạn lập biên bản trả nhà rồi bảng khấu
                      trừ cọc. Khách có số ngày này (từ 1 đến 15 ngày, tính cả
                      ngày nghỉ) để đồng ý hoặc phản đối. Nếu khách không phản
                      hồi trong hạn, nội dung được xem là đã đồng ý. Số ngày
                      được ghi vào điều Bàn giao và hoàn trả nhà ở thuê của hợp
                      đồng (khoản 3 và 4).
                    </p>
                  </section>

                  <LeaseTermsFields
                    duration={duration}
                    pkg={pkg}
                    onChange={patch => handleLeaseTermsChange(duration, patch)}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {currentPackages.filter(p => p.status === 'active').length === 0 && (
        <div className="flex items-center gap-2 rounded-lg bg-surface-muted p-2.5 text-xs text-muted">
          <Info className="h-4 w-4 text-primary shrink-0" />
          <span>
            Nếu bạn không chọn gói cụ thể, hệ thống sẽ tự động tạo một gói chuẩn{' '}
            <strong>12 tháng</strong> từ giá thuê cơ bản bên trên với chính sách
            cọc 1 tháng.
          </span>
        </div>
      )}
    </div>
  )
}
