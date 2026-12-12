import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApartmentItem, RentalPackageItem } from '@/entities/properties'
import { CostBreakdownPanel } from './cost-breakdown-panel'

const fmt = (v: number): string => `${v.toLocaleString('vi-VN')} đ`

const pkg = {
  packageId: 'p1',
  durationMonths: 12,
  status: 'active',
  monthlyRent: 13_000_000,
  resolvedDepositAmount: 26_000_000,
  resolvedHoldingDepositAmount: 5_000_000,
  resolvedSecurityTopUpAmount: 21_000_000,
  resolvedPrepaidRentAmount: 13_000_000,
} as RentalPackageItem

describe('CostBreakdownPanel', () => {
  it('shows package costs and total', () => {
    render(
      <CostBreakdownPanel
        property={{ rentalPackages: [pkg] } as ApartmentItem}
        monthlyRent={13_000_000}
        formatCurrency={fmt}
      />
    )
    expect(screen.getByText('Tiền cần chuẩn bị khi thuê')).toBeTruthy()
    expect(screen.getByText(fmt(39_000_000))).toBeTruthy()
    expect(screen.queryByText(/Ước tính từ giá niêm yết/)).toBeNull()
  })

  it('shows estimate note when listing has no package', () => {
    render(
      <CostBreakdownPanel
        property={{ rentalPackages: [] } as unknown as ApartmentItem}
        monthlyRent={13_000_000}
        formatCurrency={fmt}
      />
    )
    expect(screen.getByText(/Ước tính từ giá niêm yết/)).toBeTruthy()
  })
})
