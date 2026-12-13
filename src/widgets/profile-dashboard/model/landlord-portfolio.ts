import type { ContractItem, ContractStatus } from '@/features/contracts'
import type { LandlordApartmentItem } from '@/features/apartment-posting'
import type {
  LandlordAlert,
  LandlordPortfolio,
  LandlordStats,
  Property,
} from './types'

/** Hợp đồng đã kết thúc: không còn quyết định trạng thái căn hộ. */
const CLOSED: ContractStatus[] = ['cancelled', 'terminated', 'completed']
const PENDING: ContractStatus[] = [
  'draft',
  'deposit-pending',
  'deposit-paid',
  'awaiting-signature',
  'fully-signed-pending-deposit',
]

export const EMPTY_STATS: LandlordStats = {
  total: 0,
  occupied: 0,
  occupancyPct: 0,
  monthlyRevenue: 0,
}

/** Hợp đồng hiện hành của một căn: ưu tiên đang hiệu lực, sau đó hợp đồng chưa hoàn tất mới nhất. */
export function currentContract(
  propertyId: string,
  contracts: ContractItem[]
): ContractItem | undefined {
  const open = contracts.filter(
    c => c.propertyId === propertyId && !CLOSED.includes(c.status)
  )
  return (
    open.find(c => c.status === 'active') ??
    [...open].sort((a, b) => b.startDate.localeCompare(a.startDate))[0]
  )
}

function propertyStatus(contract?: ContractItem): Property['status'] {
  if (contract?.status === 'active') return 'Đang thuê'
  if (contract && PENDING.includes(contract.status)) return 'Đang chờ cọc'
  return 'Trống'
}

const ALERT_BY_STATUS: Partial<
  Record<ContractStatus, Pick<LandlordAlert, 'type' | 'message'>>
> = {
  'deposit-pending': { type: 'danger', message: 'Chờ khách thuê nộp cọc' },
  'deposit-paid': {
    type: 'warning',
    message: 'Đã nhận cọc, chờ ký duyệt hợp đồng',
  },
  'awaiting-signature': { type: 'warning', message: 'Chờ ký hợp đồng điện tử' },
  'fully-signed-pending-deposit': {
    type: 'warning',
    message: 'Đã ký hợp đồng, chờ khách nộp cọc',
  },
}

type BuiltPortfolio = Omit<
  LandlordPortfolio,
  'isLive' | 'isLoading' | 'isError' | 'status' | 'retry'
>

/** Gộp tin đăng + hợp đồng của chủ nhà thành danh mục căn hộ, số liệu và cảnh báo. */
export function buildPortfolio(
  listings: LandlordApartmentItem[],
  contracts: ContractItem[]
): BuiltPortfolio {
  const properties: Property[] = []
  const contractByProperty: Record<string, ContractItem> = {}
  const alerts: LandlordAlert[] = []
  let monthlyRevenue = 0

  for (const l of listings) {
    const contract = currentContract(l.id, contracts)
    // tin chưa duyệt / bị từ chối / hết hạn mà chưa có hợp đồng thì chưa phải căn đang quản lý
    if (!contract && !['available', 'unavailable'].includes(l.status)) continue

    properties.push({
      id: l.id,
      name: l.title,
      status: propertyStatus(contract),
      code: contract?.contractCode ?? '—',
      price: l.priceMonthly,
      contractId: contract?._id,
    })
    if (!contract) continue
    contractByProperty[l.id] = contract

    const note = ALERT_BY_STATUS[contract.status]
    if (note)
      alerts.push({
        id: `contract-${contract._id}`,
        ...note,
        propertyName: l.title,
      })

    if (contract.status === 'active') {
      monthlyRevenue += contract.monthlyRent
    }
  }

  const occupied = properties.filter(p => p.status === 'Đang thuê').length
  const stats: LandlordStats = {
    total: properties.length,
    occupied,
    occupancyPct: properties.length
      ? Math.round((occupied / properties.length) * 1000) / 10
      : 0,
    monthlyRevenue,
  }
  return {
    properties,
    stats,
    contractByProperty,
    alerts,
  }
}
