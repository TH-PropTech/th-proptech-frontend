import { describe, expect, it } from 'vitest'
import { formatDateTime, formatIsoDateTime } from './format-date-time'

describe('formatDateTime', () => {
  it('formats datetime-local values as dd/mm/yyyy HH:mm', () => {
    expect(formatDateTime('2026-12-09T08:05')).toBe('09/12/2026 08:05')
  })

  it('keeps empty or malformed input unchanged', () => {
    expect(formatDateTime('')).toBe('')
    expect(formatDateTime('abc')).toBe('abc')
  })
})

describe('formatIsoDateTime', () => {
  it('formats ISO time as dd/mm/yyyy HH:mm in Vietnam time without seconds', () => {
    expect(formatIsoDateTime('2026-12-09T03:05:42Z')).toBe('09/12/2026 10:05')
  })

  it('keeps invalid input unchanged', () => {
    expect(formatIsoDateTime('abc')).toBe('abc')
  })
})
