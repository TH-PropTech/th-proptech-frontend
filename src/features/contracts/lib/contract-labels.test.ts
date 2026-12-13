import { describe, expect, it } from 'vitest'
import {
  CONTRACT_STATUS_META,
  getContractStatusLabel,
  getContractStatusMeta,
  needsTenantAction,
  isDepositPaid,
  getLedgerStatusLabel,
  getLegalBasisLabel,
  getLegalBasisSourceUrl,
  getLegalProfileLabel,
  getTemplateLabel,
  getFlowReasonLabel,
  getMoveOutPhaseLabel,
  getPaymentMethodLabel,
  humanizeCode,
} from './contract-labels'

describe('contract labels', () => {
  it('maps known statuses to Vietnamese and passes unknown through', () => {
    expect(getContractStatusLabel('awaiting-signature')).toBe('Chờ ký hợp đồng')
    expect(getContractStatusLabel('completed')).toBe('Đã hoàn tất')
    expect(getContractStatusLabel('something-new')).toBe('something-new')
  })

  it('provides status meta with consistent tones and tenant action helper', () => {
    expect(CONTRACT_STATUS_META.active).toEqual({
      label: 'Đang hiệu lực',
      tone: 'success',
    })
    expect(getContractStatusMeta('completed')).toEqual({
      label: 'Đã hoàn tất',
      tone: 'success',
    })
    expect(getContractStatusMeta('terminated')?.tone).toBe('neutral-muted')
    expect(getContractStatusMeta(null)).toBeNull()

    expect(needsTenantAction('awaiting-signature', false)).toBe(true)
    expect(needsTenantAction('awaiting-signature', undefined)).toBe(true)
    expect(needsTenantAction('awaiting-signature', true)).toBe(false)
    expect(needsTenantAction('fully-signed-pending-deposit', true)).toBe(true)
    expect(needsTenantAction('active', true)).toBe(false)
    expect(needsTenantAction('completed', true)).toBe(false)
  })

  it('resolves legal basis names and sources, humanizing unknown ids', () => {
    expect(
      getLegalBasisLabel('DECREE_96_2024_APPENDIX_II_RESIDENTIAL_LEASE')
    ).toContain('Nghị định 96/2024/NĐ-CP')
    expect(
      getLegalBasisSourceUrl('DECREE_96_2024_APPENDIX_II_RESIDENTIAL_LEASE')
    ).toMatch(/^https:\/\//)
    expect(getLegalBasisLabel('NEW_UNKNOWN_BASIS')).toBe('New unknown basis')
    expect(getLegalBasisSourceUrl('NEW_UNKNOWN_BASIS')).toBeNull()
  })

  it('labels legal profile, template and ledger status', () => {
    expect(getLegalProfileLabel('PRIVATE_CIVIL_APARTMENT_LEASE')).toBe(
      'Thuê căn hộ giữa cá nhân'
    )
    expect(getTemplateLabel('VN_INDIVIDUAL_RESIDENTIAL_LEASE', 7)).toBe(
      'Mẫu thuê nhà ở cá nhân (bản 7)'
    )
    expect(getLedgerStatusLabel('failed-retryable')).toBe('Lỗi, đang thử lại')
    expect(humanizeCode('SOME_RAW_CODE')).toBe('Some raw code')
  })

  it('treats paid, transferred and released deposits as paid', () => {
    expect(isDepositPaid('paid')).toBe(true)
    expect(isDepositPaid('transferred')).toBe(true)
    expect(isDepositPaid('released')).toBe(true)
    expect(isDepositPaid('refunded')).toBe(false)
    expect(isDepositPaid('pending')).toBe(false)
    expect(isDepositPaid(undefined)).toBe(false)
  })
  it('names the move-out phases in plain Vietnamese', () => {
    expect(getMoveOutPhaseLabel('awaiting-move-out')).toBe('Chờ trả nhà')
    expect(getMoveOutPhaseLabel('awaiting-deposit-settlement')).toBe(
      'Chờ quyết toán cọc'
    )
    expect(getMoveOutPhaseLabel('settled')).toBe('Đã quyết toán')
    expect(getMoveOutPhaseLabel('NEW_PHASE_X')).toBe('New phase x')
  })

  it('translates flow reason codes and never prints a raw UPPER_SNAKE code', () => {
    expect(getFlowReasonLabel('MOVE_OUT_HANDOVER_NOT_COMPLETED')).toMatch(
      /biên bản trả nhà/
    )
    expect(getFlowReasonLabel('SOMETHING_NEW_HERE')).not.toMatch(/[A-Z]{3,}_/)
    expect(getFlowReasonLabel(null)).toMatch(/Đang chờ/)
  })

  it('labels payment methods and humanizes unknown', () => {
    expect(getPaymentMethodLabel('MOC_WALLET')).toBe('Ví Mộc')
    expect(getPaymentMethodLabel('UNKNOWN_PAYMENT_GATEWAY')).toBe(
      'Unknown payment gateway'
    )
  })

  it('enforces leak check: no banned terms and no raw UPPER_SNAKE codes', () => {
    const BANNED_TERMS = ['ký quỹ', 'PayOS', 'Techcombank', 'khóa bảo chứng']
    const UPPER_SNAKE_REGEX = /[A-Z]{3,}(_[A-Z0-9]+){2,}/

    const outputs = [
      getLegalBasisLabel('DECREE_96_2024_APPENDIX_II_RESIDENTIAL_LEASE'),
      getLegalProfileLabel('PRIVATE_CIVIL_APARTMENT_LEASE'),
      getTemplateLabel('VN_INDIVIDUAL_RESIDENTIAL_LEASE'),
      getLedgerStatusLabel('confirmed'),
      getMoveOutPhaseLabel('awaiting-move-out'),
      getPaymentMethodLabel('MOC_WALLET'),
      getFlowReasonLabel('MOVE_OUT_HANDOVER_COMPLETED_IMMUTABLE'),
    ]

    for (const output of outputs) {
      expect(output).not.toMatch(UPPER_SNAKE_REGEX)
      for (const banned of BANNED_TERMS) {
        expect(output.toLowerCase()).not.toContain(banned.toLowerCase())
      }
    }
  })
})
