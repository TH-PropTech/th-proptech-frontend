import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Hợp đồng của tôi | TH-PropTech',
  description: 'Danh sách hợp đồng thuê nằm trong mục Hành trình thuê.',
}

/** Danh sách hợp đồng nằm ở tab Hành trình thuê của hồ sơ; `/contracts` trỏ về đó thay vì 404. */
export default function ContractsIndexPage(): never {
  redirect('/profile?tab=progress')
}
