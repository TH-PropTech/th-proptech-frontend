'use client'

import type { ReactElement } from 'react'
import { ApartmentReviewsList } from '@/features/apartment-reviews'

export function PropertyReviews({
  apartmentId,
}: {
  apartmentId: string
}): ReactElement {
  return <ApartmentReviewsList apartmentId={apartmentId} />
}
