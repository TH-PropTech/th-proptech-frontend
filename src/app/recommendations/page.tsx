import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Nhu cầu thuê nhà | TH-PropTech',
  description: 'Khai nhu cầu thuê nhà trong hồ sơ để nhận gợi ý căn hộ.',
}

/** Trang khảo sát riêng đã bỏ; liên kết cũ trỏ về tab nhu cầu thuê trong hồ sơ. */
export default function RecommendationsPage(): never {
  redirect('/profile?tab=rental-needs')
}
