import type { Metadata } from 'next'
import { SmartCaGuide } from '@/widgets/smartca-guide'

export const metadata: Metadata = {
  title: 'Hướng dẫn VNPT SmartCA — TH PropTech',
  description:
    'Cài đặt, kích hoạt và ký hợp đồng bằng chữ ký số VNPT SmartCA, kèm video và tài liệu chính thức của VNPT.',
}

export default function SmartCaPage(): React.ReactElement {
  return <SmartCaGuide />
}
