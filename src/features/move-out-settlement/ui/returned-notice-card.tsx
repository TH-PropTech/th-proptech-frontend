'use client'

import { useState, type FormEvent, type ReactElement } from 'react'
import { Button } from '@/shared/ui/button'
import { reportMoveOutReturned } from '../api/move-out-api'
import {
  canReportReturned,
  getReturnNoticeState,
  type ReturnNoticeInput,
} from '../lib/move-out-gates'
import { getReturnNoticeBanner } from '../lib/move-out-labels'
import { useActionRunner } from '../model/use-move-out-resources'
import { useNow } from '../model/use-now'
import type { MoveOutRole } from './move-out-handover-section'
import { FIELD_CLASS } from './note-action'

export interface ReturnedNoticeCardProps extends Omit<
  ReturnNoticeInput,
  'now'
> {
  contractId: string
  role: MoveOutRole
  onChanged?: (() => unknown) | undefined
}

const localDate = (time: number): string => {
  const date = new Date(time)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Banner hạn trả nhà, hạn ghi biên bản, và form "Tôi đã trả nhà" cho khách. */
export function ReturnedNoticeCard({
  contractId,
  role,
  onChanged,
  ...input
}: ReturnedNoticeCardProps): ReactElement | null {
  const now = useNow()
  const [returnedAt, setReturnedAt] = useState('')
  const [note, setNote] = useState('')
  const runner = useActionRunner(onChanged ?? (() => undefined))
  const state = getReturnNoticeState({ ...input, now })
  const canReport = role === 'tenant' && canReportReturned(input)
  if (!state && !canReport) return null

  const banner = state
    ? getReturnNoticeBanner(state, role, {
        effectiveAt: input.terminationEffectiveAt,
        recordDueAt: input.returnNotice?.recordDueAt,
      })
    : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!returnedAt) return
    void runner.run(
      () =>
        reportMoveOutReturned(contractId, {
          // Giữa trưa giờ máy để ngày không lệch khi đổi sang giờ Việt Nam.
          returnedAt: new Date(`${returnedAt}T12:00:00`).toISOString(),
          ...(note.trim() ? { note: note.trim() } : {}),
        }),
      'Chưa gửi được báo trả nhà. Vui lòng thử lại.'
    )
  }

  return (
    <section
      data-testid="move-out-returned-notice"
      className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs"
    >
      {banner ? (
        <div role="status">
          <p className="font-semibold text-[var(--fg)]">{banner.title}</p>
          <p className="text-[var(--muted)]">{banner.body}</p>
        </div>
      ) : null}
      {canReport ? (
        <form
          onSubmit={handleSubmit}
          aria-label="Báo đã trả nhà"
          className="space-y-2"
        >
          <p className="text-[var(--muted)]">
            Nếu bạn đã trả nhà mà chủ nhà chưa ghi biên bản, hãy báo ở đây. Chủ
            nhà sẽ được nhắc ghi biên bản trả nhà.
          </p>
          <label className="block">
            Ngày trả nhà
            <input
              required
              type="date"
              max={localDate(now)}
              value={returnedAt}
              onChange={event => setReturnedAt(event.target.value)}
              className={FIELD_CLASS}
            />
          </label>
          <label className="block">
            Ghi chú (không bắt buộc)
            <textarea
              maxLength={1000}
              value={note}
              onChange={event => setNote(event.target.value)}
              className={FIELD_CLASS}
            />
          </label>
          {runner.error ? (
            <p role="alert" className="text-[var(--danger)]">
              {runner.error}
            </p>
          ) : null}
          <Button
            type="submit"
            className="min-h-11"
            disabled={runner.busy || !returnedAt}
          >
            Tôi đã trả nhà
          </Button>
        </form>
      ) : null}
    </section>
  )
}
