import { describe, expect, it } from 'vitest'
import type { ContractIntegrityResult } from '@/features/contracts'
import { paymentReturnNotice, toIntegrityView } from './use-contract-workspace'

describe('paymentReturnNotice', () => {
  it('shows confirmed notice when purpose is deposit and deposit is paid', () => {
    expect(paymentReturnNotice('succeeded', 'paid', 'deposit')).toBe(
      'Thanh toán đã được hệ thống xác nhận.'
    )
    expect(paymentReturnNotice('failed', 'paid', 'deposit')).toBe(
      'Thanh toán đã được hệ thống xác nhận.'
    )
  })

  it('shows failed notice for failed rent even after deposit is paid', () => {
    expect(paymentReturnNotice('failed', 'paid', 'rent')).toBe(
      'Thanh toán chưa hoàn tất hoặc đã bị hủy. Bạn có thể thử lại.'
    )
  })

  it('never shows confirmed notice when purpose is missing even if deposit is paid', () => {
    expect(paymentReturnNotice('succeeded', 'paid', null)).toBe(
      'Đã quay lại từ cổng thanh toán. Hệ thống đang chờ cổng xác nhận giao dịch; trạng thái sẽ tự cập nhật.'
    )
    expect(paymentReturnNotice('succeeded', 'paid', undefined)).toBe(
      'Đã quay lại từ cổng thanh toán. Hệ thống đang chờ cổng xác nhận giao dịch; trạng thái sẽ tự cập nhật.'
    )
    expect(paymentReturnNotice('failed', 'paid', null)).toBe(
      'Thanh toán chưa hoàn tất hoặc đã bị hủy. Bạn có thể thử lại.'
    )
  })

  it('shows pending confirmation notice for succeeded hint when deposit is not confirmed', () => {
    expect(paymentReturnNotice('succeeded', 'pending', 'deposit')).toBe(
      'Đã quay lại từ cổng thanh toán. Hệ thống đang chờ cổng xác nhận giao dịch; trạng thái sẽ tự cập nhật.'
    )
    expect(paymentReturnNotice('succeeded', 'paid', 'rent')).toBe(
      'Đã quay lại từ cổng thanh toán. Hệ thống đang chờ cổng xác nhận giao dịch; trạng thái sẽ tự cập nhật.'
    )
    expect(paymentReturnNotice('succeeded', 'pending', 'settlement')).toBe(
      'Đã quay lại từ cổng thanh toán. Hệ thống đang chờ cổng xác nhận giao dịch; trạng thái sẽ tự cập nhật.'
    )
    expect(paymentReturnNotice('succeeded', 'pending', 'invoice')).toBe(
      'Đã quay lại từ cổng thanh toán. Hệ thống đang chờ cổng xác nhận giao dịch; trạng thái sẽ tự cập nhật.'
    )
  })

  it('shows failed notice when hint is failed and purpose is not confirmed deposit', () => {
    expect(paymentReturnNotice('failed', 'pending', 'deposit')).toBe(
      'Thanh toán chưa hoàn tất hoặc đã bị hủy. Bạn có thể thử lại.'
    )
    expect(paymentReturnNotice('failed', 'unpaid', 'rent')).toBe(
      'Thanh toán chưa hoàn tất hoặc đã bị hủy. Bạn có thể thử lại.'
    )
  })
})

describe('toIntegrityView', () => {
  const base: ContractIntegrityResult = {
    isValid: false,
    verificationStatus: 'invalid',
    currentHash: 'a',
    storedHash: 'b',
    blockchainAddress: null,
    onChain: null,
    signatureIntegrity: 'valid',
    padesSignatures: [
      {
        index: 0,
        signerSerial: '0a',
        signerSubjectCN: 'Landlord',
        signingTime: null,
        valid: true,
      },
    ],
    layers: {
      offChain: { status: 'mismatch', hash: 'a', reason: 'X' },
      artifact: { status: 'valid', hash: 'c' },
      onChain: { status: 'valid', hash: 'c' },
    },
  }

  it('keeps the full verify result (layers, signatures) next to the verdict', () => {
    const view = toIntegrityView(base)
    expect(view).toMatchObject({
      isValid: false,
      verificationStatus: 'invalid',
      layers: base.layers,
      signatureIntegrity: 'valid',
      padesSignatures: base.padesSignatures,
    })
    expect(view.message).toMatch(/sai lệch/)
  })

  it('preserves the tri-state verdicts without claiming validity', () => {
    expect(
      toIntegrityView({
        ...base,
        isValid: null,
        verificationStatus: 'unavailable',
      })
    ).toMatchObject({ isValid: null, verificationStatus: 'unavailable' })
    expect(
      toIntegrityView({
        ...base,
        isValid: null,
        verificationStatus: 'not-recorded',
      })
    ).toMatchObject({ isValid: null, verificationStatus: 'not-recorded' })
    expect(
      toIntegrityView({ ...base, isValid: true, verificationStatus: 'valid' })
    ).toMatchObject({ isValid: true, verificationStatus: 'valid' })
  })
})
