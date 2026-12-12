import {
  Camera,
  Clock3,
  FileText,
  ListChecks,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { Progress } from '@/shared/ui/progress'
import type { QualityScoreResult } from '../api/listing-quality-api'
const ICONS: Record<string, typeof Camera> = {
  photos: Camera,
  description: FileText,
  completeness: ListChecks,
  amenities: Sparkles,
  freshness: Clock3,
  location: MapPin,
}
const GRADE_LABEL: Record<QualityScoreResult['grade'], string> = {
  excellent: 'Xuất sắc',
  good: 'Tốt',
  fair: 'Khá',
  poor: 'Cần cải thiện',
}

export function QualityScoreCard({
  result,
  compact = false,
}: {
  result: QualityScoreResult
  /** Chỉ hiện điểm và hạng, ẩn chi tiết từng tiêu chí. */
  compact?: boolean
}): React.ReactElement {
  return (
    <section>
      <h3 className="flex items-center gap-2 font-marketing text-base font-bold text-fg">
        <span className="h-2 w-2 rounded-full bg-primary" />
        Chất lượng tin đăng
      </h3>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="font-display text-3xl font-black leading-none text-fg">
          {result.score}
          <span className="text-sm font-semibold text-muted">/100</span>
        </p>
        <Badge
          variant="secondary"
          className={
            result.grade === 'poor'
              ? 'bg-danger/10 text-danger'
              : 'bg-primary-soft text-primary'
          }
        >
          {GRADE_LABEL[result.grade]}
        </Badge>
      </div>
      <Progress value={result.score} className="mt-3 h-2" />
      {!compact && (
        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
          {result.breakdown.map(item => {
            const Icon = ICONS[item.category] ?? ListChecks
            return (
              <div key={item.category}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-fg">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                    {item.label}
                  </span>
                  <span className="text-muted">
                    {item.score}/{item.maxScore}
                  </span>
                </div>
                <Progress value={(item.score / item.maxScore) * 100} />
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
