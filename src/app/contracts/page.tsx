import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Hợp đồng của tôi | TH-PropTech',
  description:
    'Danh sách hợp đồng thuê nằm trong mục Hồ sơ thuê đã lọc hợp đồng.',
}

/** Lối vào hợp đồng trên web đi qua danh sách hồ sơ thuê đã lọc "Có hợp đồng"; `/contracts/[id]/**` không đổi. */
export default function ContractsIndexPage(): never {
  redirect('/profile?tab=rental-applications&filter=has-contract')
}
