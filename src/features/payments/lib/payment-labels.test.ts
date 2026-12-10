import { describe, expect, it } from 'vitest'
import { formatPaymentDescription } from './payment-labels'

describe('formatPaymentDescription', () => {
  it('maps Rent YYYY-MM to Vietnamese label', () => {
    expect(formatPaymentDescription('Rent 2028-05')).toBe(
      'Tiền thuê tháng 05/2028'
    )
  })

  it('handles month boundaries 01 and 12', () => {
    expect(formatPaymentDescription('Rent 2028-01')).toBe(
      'Tiền thuê tháng 01/2028'
    )
    expect(formatPaymentDescription('Rent 2028-12')).toBe(
      'Tiền thuê tháng 12/2028'
    )
  })

  it('normalizes YYYY-MM periods in Vietnamese strings and keeps other text', () => {
    expect(formatPaymentDescription('Lãi chậm trả 2030-01')).toBe(
      'Lãi chậm trả 01/2030'
    )
    expect(formatPaymentDescription('Landlord platform commission')).toBe(
      'Landlord platform commission'
    )
  })

  it('falls back for empty, null and undefined', () => {
    expect(formatPaymentDescription('')).toBe('Chưa cập nhật')
    expect(formatPaymentDescription('   ')).toBe('Chưa cập nhật')
    expect(formatPaymentDescription(null)).toBe('Chưa cập nhật')
    expect(formatPaymentDescription(undefined)).toBe('Chưa cập nhật')
  })

  it('falls back without the raw value for invalid months', () => {
    expect(formatPaymentDescription('Rent 2028-13')).toBe('Tiền thuê')
    expect(formatPaymentDescription('Rent 2028-00')).toBe('Tiền thuê')
  })
})
