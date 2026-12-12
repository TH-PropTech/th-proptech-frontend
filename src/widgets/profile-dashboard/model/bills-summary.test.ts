import { describe, expect, it } from 'vitest'
import {
  isBillOverdue,
  listBillContracts,
  shortContractCode,
  sortBills,
  splitBills,
  summarizeBills,
} from './bills-summary'
import type { RentalBill } from './types'

const bill = (over: Partial<RentalBill>): RentalBill => ({
  id: 'b',
  title: 't',
  dueDate: '2026-03-01',
  amount: 1000,
  status: 'unpaid',
  ...over,
})

describe('sortBills', () => {
  it('puts unpaid first, ordered by due date; paid last', () => {
    const a = bill({ id: 'A', status: 'paid', dueDate: '2026-01-01' })
    const b = bill({ id: 'B', dueDate: '2026-03-10' })
    const c = bill({ id: 'C', dueDate: '2026-03-05' })
    expect(sortBills([a, b, c]).map(x => x.id)).toEqual(['C', 'B', 'A'])
  })

  it('places text due dates after dated unpaid bills, keeping input order', () => {
    const t1 = bill({ id: 'T1', dueDate: 'Ngày 5 hàng tháng' })
    const d = bill({ id: 'D', dueDate: '2026-03-05T00:00:00.000Z' })
    const t2 = bill({ id: 'T2', dueDate: 'Ngày 6 hàng tháng' })
    expect(sortBills([t1, d, t2]).map(x => x.id)).toEqual(['D', 'T1', 'T2'])
  })

  it('does not mutate the input', () => {
    const input = [bill({ id: 'P', status: 'paid' }), bill({ id: 'U' })]
    sortBills(input)
    expect(input.map(x => x.id)).toEqual(['P', 'U'])
  })
})

describe('summarizeBills', () => {
  it('totals unpaid and paid, and finds the nearest dated due date', () => {
    const s = summarizeBills([
      bill({ amount: 10, dueDate: '2026-03-10' }),
      bill({ amount: 5, dueDate: '2026-03-05' }),
      bill({ amount: 7, dueDate: 'Ngày 5 hàng tháng' }),
      bill({ amount: 100, status: 'paid' }),
    ])
    expect(s).toEqual({
      unpaidTotal: 22,
      unpaidCount: 3,
      nextDueDate: '2026-03-05',
      paidTotal: 100,
      paidCount: 1,
    })
  })

  it('returns zeros and null date when empty or all paid', () => {
    expect(summarizeBills([]).nextDueDate).toBeNull()
    expect(summarizeBills([bill({ status: 'paid' })]).unpaidCount).toBe(0)
  })
})

describe('isBillOverdue', () => {
  const now = new Date('2026-06-15T10:00:00')

  it('is overdue only for unpaid bills with a past calendar date', () => {
    expect(isBillOverdue(bill({ dueDate: '2026-06-14' }), now)).toBe(true)
    expect(isBillOverdue(bill({ dueDate: '2026-06-15' }), now)).toBe(false)
    expect(isBillOverdue(bill({ dueDate: '2026-06-20' }), now)).toBe(false)
  })

  it('ignores paid bills and text due dates', () => {
    expect(
      isBillOverdue(bill({ dueDate: '2026-01-01', status: 'paid' }), now)
    ).toBe(false)
    expect(isBillOverdue(bill({ dueDate: 'Ngày 5 hàng tháng' }), now)).toBe(
      false
    )
  })
})

describe('listBillContracts', () => {
  const mk = (id: string, contractId: string): RentalBill => ({
    id,
    title: id,
    dueDate: '2026-03-01',
    amount: 1,
    status: 'unpaid',
    contractId,
    contractCode: `HD-${contractId}`,
    propertyName: `Căn ${contractId}`,
  })
  const bills = [mk('1', 'A'), mk('2', 'B'), mk('3', 'A')]

  it('lists each contract once in order of appearance', () => {
    expect(listBillContracts(bills).map(c => c.id)).toEqual(['A', 'B'])
  })
})

describe('shortContractCode', () => {
  it('keeps the last 4 chars with a leading ellipsis; short codes unchanged', () => {
    expect(shortContractCode('67f0a1b2c3d42d97')).toBe('…2d97')
    expect(shortContractCode('HD01')).toBe('HD01')
  })
})

describe('splitBills', () => {
  const paid = (id: string, dueDate: string): RentalBill =>
    bill({ id, status: 'paid', dueDate })

  it('shows every unpaid bill and only the 5 newest paid, newest first', () => {
    const bills = [
      bill({ id: 'U1', dueDate: '2026-05-01' }),
      bill({ id: 'U2', dueDate: '2026-04-01' }),
      ...['01', '02', '03', '04', '05', '06', '07'].map(m =>
        paid(`P${m}`, `2025-${m}-01`)
      ),
    ]
    const r = splitBills(bills)
    expect(r.unpaid.map(b => b.id)).toEqual(['U2', 'U1'])
    expect(r.paidShown.map(b => b.id)).toEqual([
      'P07',
      'P06',
      'P05',
      'P04',
      'P03',
    ])
    expect(r.paidHidden.map(b => b.id)).toEqual(['P02', 'P01'])
  })

  it('hides nothing when paid bills fit the limit', () => {
    const r = splitBills([paid('P1', '2025-01-01'), paid('P2', '2025-02-01')])
    expect(r.paidHidden).toHaveLength(0)
    expect(r.paidShown).toHaveLength(2)
  })
})
