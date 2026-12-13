import type { Metadata } from 'next'
import { AiRecommendationPage } from '@/widgets/ai-recommendation-page'

export const metadata: Metadata = {
  title: 'Gợi ý căn hộ AI',
  description:
    'Khảo sát nhu cầu và nhận gợi ý căn hộ phù hợp tài chính, vị trí, tiện ích nhờ mô hình Naive Bayes.',
}

export default function RecommendationsPage(): React.ReactElement {
  return <AiRecommendationPage />
}
