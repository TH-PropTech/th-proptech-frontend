import { describe, expect, it } from 'vitest'
import { formatVnd } from './format-vnd'

describe('formatVnd', () => {
  it('formats standard amounts with dot separators and ₫ symbol', () => {
    expect(formatVnd(1_000_000)).toBe('1.000.000 ₫')
    expect(formatVnd(18_000_000)).toBe('18.000.000 ₫')
    expect(formatVnd(100_000)).toBe('100.000 ₫')
  })

  it('formats small amounts and zero without VND/đ/M VND', () => {
    expect(formatVnd(0)).toBe('0 ₫')
    expect(formatVnd(10)).toBe('10 ₫')
  })

  it('returns em-dash for null, undefined, or non-finite values', () => {
    expect(formatVnd(null)).toBe('—')
    expect(formatVnd(undefined)).toBe('—')
    expect(formatVnd(Number.NaN)).toBe('—')
  })
})
