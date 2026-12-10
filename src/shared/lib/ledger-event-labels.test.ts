import { describe, expect, it } from 'vitest'
import { ledgerAggregateLabel, ledgerEventLabel } from './ledger-event-labels'

describe('ledgerEventLabel', () => {
  it.each([
    ['contract.activated', 'Kích hoạt hợp đồng'],
    ['createContract', 'Kích hoạt hợp đồng'],
    ['deposit.paid', 'Thanh toán đặt cọc'],
    ['deposit.released', 'Giải ngân tiền cọc'],
    ['deposit.refunded', 'Hoàn trả tiền cọc'],
    ['payment.paid', 'Thanh toán'],
    ['contract.amendment-effective', 'Phụ lục có hiệu lực'],
    ['contract.terminated', 'Chấm dứt hợp đồng'],
    ['governance.published', 'Phát hành bản chốt quản trị'],
    ['GOVERNANCE_SNAPSHOT_PUBLISHED', 'Phát hành bản chốt quản trị'],
    ['move-in.settled', 'Quyết toán nhận nhà'],
    ['MOVE_IN_SETTLED', 'Quyết toán nhận nhà'],
    ['handover.completed', 'Bàn giao nhận nhà'],
    ['HANDOVER_RECORDED', 'Bàn giao nhận nhà'],
    ['deposit-statement.submitted', 'Bảng khấu trừ cọc'],
    ['recordDepositStatement', 'Bảng khấu trừ cọc'],
    ['deposit-refund.recorded', 'Hoàn cọc'],
    ['recordDepositRefund', 'Hoàn cọc'],
    ['move-out-handover.completed', 'Biên bản trả nhà'],
    ['recordMoveOutHandover', 'Biên bản trả nhà'],
  ])('labels the known event %s', (type, label) => {
    expect(ledgerEventLabel(type)).toBe(label)
  })

  it('never shows the refund id carried by a concrete deposit-refund event type', () => {
    expect(
      ledgerEventLabel('deposit-refund.3f2b8c1e-9d4a-4c55-b7a1-0e6f5d2a1c11')
    ).toBe('Hoàn cọc')
  })

  it('renders a safe generic label for an unknown future event type', () => {
    expect(ledgerEventLabel('future.event-type')).toBe('future event type')
    expect(ledgerEventLabel('FUTURE_THING_HAPPENED')).toBe(
      'FUTURE THING HAPPENED'
    )
  })

  it('strips markup and control characters from unknown values', () => {
    expect(ledgerEventLabel('<img src=x onerror=1>evil')).toBe(
      'img src x onerror 1 evil'
    )
    expect(ledgerEventLabel('a'.repeat(200)).length).toBeLessThanOrEqual(48)
  })

  it('falls back when the value is empty or unusable', () => {
    expect(ledgerEventLabel('')).toBe('Sự kiện lưu trữ')
    expect(ledgerEventLabel('   ')).toBe('Sự kiện lưu trữ')
    expect(ledgerEventLabel(null)).toBe('Sự kiện lưu trữ')
    expect(ledgerEventLabel('!!!')).toBe('Sự kiện lưu trữ')
  })
})

describe('ledgerAggregateLabel', () => {
  it('labels the supported aggregates and humanizes unknown ones', () => {
    expect(ledgerAggregateLabel('contract')).toBe('Hợp đồng')
    expect(ledgerAggregateLabel('deposit')).toBe('Đặt cọc')
    expect(ledgerAggregateLabel('payment')).toBe('Thanh toán')
    expect(ledgerAggregateLabel('deposit-statement')).toBe('Bảng khấu trừ cọc')
    expect(ledgerAggregateLabel('deposit-refund')).toBe('Hoàn cọc')
    expect(ledgerAggregateLabel('move-out-handover')).toBe('Biên bản trả nhà')
    expect(ledgerAggregateLabel('contract-amendment')).toBe('Phụ lục')
    expect(ledgerAggregateLabel('governance-snapshot')).toBe(
      'Bản chốt quản trị'
    )
    expect(ledgerAggregateLabel('move-in-settlement')).toBe(
      'Quyết toán nhận nhà'
    )
    expect(ledgerAggregateLabel('move-in-handover')).toBe('Bàn giao nhận nhà')
    expect(ledgerAggregateLabel('brand-new-thing')).toBe('brand new thing')
  })
})
