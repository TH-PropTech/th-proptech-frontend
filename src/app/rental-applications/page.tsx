import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Hồ sơ thuê của tôi | TH-PropTech',
  description:
    'Danh sách hồ sơ thuê nằm trong mục Hồ sơ thuê trên trang cá nhân.',
}

/** Một điểm vào cho hồ sơ thuê trên web: chuyển hướng về tab Hồ sơ thuê trong /profile. */
export default function RentalApplicationsPage(): never {
  redirect('/profile?tab=rental-applications')
}
