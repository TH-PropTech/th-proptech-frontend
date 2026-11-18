import { describe, expect, it } from 'vitest'
import {
  formatMoneyDigits,
  isMoneyField,
  parseChangeInput,
  toMoneyDigits,
} from './change-request-labels'

describe('money input helpers', () => {
  it('knows which fields hold money', () => {
    expect(isMoneyField('monthlyRent')).toBe(true)
    expect(isMoneyField('deposit')).toBe(true)
    expect(isMoneyField('paymentDay')).toBe(false)
  })

  it('groups thousands as you type and drops anything that is not a digit', () => {
    expect(formatMoneyDigits('5000000')).toBe('5.000.000')
    expect(formatMoneyDigits('5.000.000 ₫')).toBe('5.000.000')
    expect(formatMoneyDigits('')).toBe('')
    expect(formatMoneyDigits('abc')).toBe('')
  })

  it('stores plain digits so the request still carries a number', () => {
    expect(toMoneyDigits('5.000.000')).toBe('5000000')
    expect(parseChangeInput('number', toMoneyDigits('5.000.000'))).toBe(5000000)
  })
})
