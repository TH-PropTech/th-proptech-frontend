'use client'

import type { ReactElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getApartmentReviews } from '../api/apartment-reviews-api'
import { RATING_KEYS, RATING_LABELS, formatScore } from '../lib/review-labels'
import { StarRating } from './star-rating'

/** Đánh giá thật của căn hộ: điểm trung bình theo tiêu chí và danh sách mới nhất trước. */
export function ApartmentReviewsList({
  apartmentId,
}: {
  apartmentId: string
}): ReactElement {
  const query = useQuery({
    queryKey: ['apartment-reviews', apartmentId],
    queryFn: () => getApartmentReviews(apartmentId),
    enabled: apartmentId.length > 0,
  })
  const data = query.data

  return (
    <section className="mx-auto max-w-6xl px-6 py-6 md:px-10">
      <div className="space-y-4 rounded-3xl border border-border bg-white p-4 shadow-sm md:p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-center">
          <h3 className="flex items-center gap-2 text-left font-marketing text-lg font-bold text-fg">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Đánh giá từ khách thuê
          </h3>
          {data?.averages ? (
            <div className="flex items-center gap-2 text-sm">
              <StarRating value={data.averages.overall} />
              <span className="font-bold text-amber-600">
                {formatScore(data.averages.overall)}
              </span>
              <span className="text-muted-foreground">
                ({data.count} đánh giá)
              </span>
            </div>
          ) : null}
        </div>

        {query.isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Đang tải đánh giá...
          </p>
        ) : null}
        {query.isError ? (
          <p role="alert" className="text-sm text-[var(--danger)]">
            Không tải được đánh giá.
          </p>
        ) : null}
        {data && data.count === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có đánh giá. Khách thuê đánh giá được sau khi kết thúc hợp
            đồng.
          </p>
        ) : null}

        {data?.averages ? (
          <dl className="grid gap-2 text-xs sm:grid-cols-4">
            {RATING_KEYS.map(key => (
              <div
                key={key}
                className="rounded-xl bg-[var(--surface-muted)] p-2"
              >
                <dt className="text-muted-foreground">{RATING_LABELS[key]}</dt>
                <dd className="font-bold text-fg">
                  {formatScore(data.averages?.[key] ?? 0)}/5
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {data && data.items.length > 0 ? (
          <ul className="space-y-5 text-left">
            {data.items.map(review => (
              <li
                key={review.id}
                data-testid="apartment-review"
                className="space-y-2 border-b border-border/40 pb-4 last:border-0"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-fg">{review.authorName}</span>
                  <span className="text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <StarRating value={review.overall} />
                  <span className="text-xs font-bold text-amber-600">
                    {formatScore(review.overall)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-fg-muted">
                  {review.comment}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}
