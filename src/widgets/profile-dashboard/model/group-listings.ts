import type { LandlordApartmentItem } from '@/features/apartment-posting'

/** Một căn hộ của chủ nhà: tin đại diện cộng lịch sử các lần đăng cùng địa chỉ. */
export interface ListingGroup {
  key: string
  item: LandlordApartmentItem
  /** Mọi lần đăng của căn hộ, mới nhất trước (gồm cả tin đại diện). */
  history: LandlordApartmentItem[]
}

const normalizeAddress = (address: string): string =>
  address.trim().toLowerCase().replace(/\s+/g, ' ')

const timeOf = (item: LandlordApartmentItem): number =>
  new Date(item.submittedAt ?? item.approvedAt ?? 0).getTime() || 0

/**
 * Gom các tin cùng địa chỉ thành một căn hộ. Tin đại diện là tin đang hiển thị,
 * nếu không có thì là tin mới nhất. Hệ thống chưa có mã căn hộ nên địa chỉ là khóa gom.
 */
export function groupListings(items: LandlordApartmentItem[]): ListingGroup[] {
  const byKey = new Map<string, LandlordApartmentItem[]>()
  for (const item of items) {
    const key = normalizeAddress(item.address) || item.id
    byKey.set(key, [...(byKey.get(key) ?? []), item])
  }

  return [...byKey.entries()]
    .map(([key, records]) => {
      const history = [...records].sort((a, b) => timeOf(b) - timeOf(a))
      const item = history.find(r => r.status === 'available') ?? history[0]!
      return { key, item, history }
    })
    .sort((a, b) => timeOf(b.item) - timeOf(a.item))
}
