'use client'

import { useState, type FormEvent, type ReactElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MessageSquareHeart } from 'lucide-react'
import { readApiErrorCode } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import {
  createContractReview,
  getContractReview,
  type ReviewRatings,
} from '../api/apartment-reviews-api'
import {
  RATING_KEYS,
  RATING_LABELS,
  REVIEW_COMMENT_MAX,
  REVIEW_COMMENT_MIN,
  formatScore,
} from '../lib/review-labels'
import { StarRating } from './star-rating'

export interface ContractReviewPanelProps {
  contractId: string
  role: 'tenant' | 'landlord'
  /** Hợp đồng đã kết thúc (completed, hoặc terminated và đã trả phòng). */
  contractEnded: boolean
}

const EMPTY: ReviewRatings = {
  responsiveness: 0,
  quality: 0,
  maintenance: 0,
  commitment: 0,
}

const ERROR_LABELS: Record<string, string> = {
  REVIEW_CONTRACT_NOT_ENDED: 'Chỉ đánh giá được sau khi hợp đồng kết thúc.',
  REVIEW_ALREADY_EXISTS_OR_LIMIT_REACHED: 'Hợp đồng này đã được đánh giá.',
}

/** Đánh giá căn hộ trong trang hợp đồng đã kết thúc: form một lần, sau đó hiện bản đã gửi. */
export function ContractReviewPanel({
  contractEnded,
  ...props
}: ContractReviewPanelProps): ReactElement | null {
  return contractEnded ? <EndedContractReview {...props} /> : null
}

function EndedContractReview({
  contractId,
  role,
}: Omit<ContractReviewPanelProps, 'contractEnded'>): ReactElement | null {
  const query = useQuery({
    queryKey: ['contract-review', contractId],
    queryFn: () => getContractReview(contractId),
  })
  const [ratings, setRatings] = useState<ReviewRatings>(EMPTY)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const review = query.data
  if (!review && role !== 'tenant') return null

  const complete =
    RATING_KEYS.every(key => ratings[key] >= 1) &&
    comment.trim().length >= REVIEW_COMMENT_MIN

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!complete || busy) return
    setBusy(true)
    setError(null)
    try {
      await createContractReview(contractId, {
        ratings,
        comment: comment.trim(),
      })
      await query.refetch()
    } catch (submitError) {
      const code = readApiErrorCode(submitError)
      setError(
        (code && ERROR_LABELS[code]) ||
          'Không gửi được đánh giá. Vui lòng thử lại.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      data-testid="contract-review-panel"
      aria-labelledby="contract-review-title"
      className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h2
        id="contract-review-title"
        className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]"
      >
        <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
        Đánh giá căn hộ
      </h2>

      {review ? (
        <div
          data-testid="contract-review-submitted"
          className="space-y-1 text-xs"
        >
          <div className="flex items-center gap-2">
            <StarRating value={review.overall} />
            <strong>{formatScore(review.overall)}</strong>
          </div>
          <p className="text-[var(--fg)]">{review.comment}</p>
        </div>
      ) : query.isSuccess ? (
        <form
          onSubmit={event => void handleSubmit(event)}
          className="space-y-3"
          data-testid="contract-review-form"
        >
          {RATING_KEYS.map(key => (
            <fieldset key={key} className="flex flex-wrap items-center gap-2">
              <legend className="w-40 text-xs text-[var(--muted)]">
                {RATING_LABELS[key]}
              </legend>
              {[1, 2, 3, 4, 5].map(score => (
                <button
                  key={score}
                  type="button"
                  aria-label={`${RATING_LABELS[key]} ${score} sao`}
                  aria-pressed={ratings[key] === score}
                  onClick={() =>
                    setRatings(current => ({ ...current, [key]: score }))
                  }
                  className={`h-9 w-9 rounded-full border text-xs font-bold ${
                    ratings[key] >= score
                      ? 'border-amber-500 bg-amber-50 text-amber-600'
                      : 'border-[var(--border)] text-[var(--muted)]'
                  }`}
                >
                  {score}
                </button>
              ))}
            </fieldset>
          ))}
          <label className="block text-xs">
            Nhận xét
            <textarea
              value={comment}
              onChange={event => setComment(event.target.value)}
              maxLength={REVIEW_COMMENT_MAX}
              rows={3}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2"
            />
          </label>
          {error ? (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            className="min-h-10"
            disabled={!complete || busy}
          >
            Gửi đánh giá
          </Button>
        </form>
      ) : null}
    </section>
  )
}
