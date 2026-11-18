'use client'

import * as React from 'react'
import { Loader2 } from 'lucide-react'
import {
  SAMPLE_TEMPLATE_VALUES,
  buildReleasePayload,
  clauseChange,
  countChangedClauses,
  publishContractTemplateRelease,
  renderTemplatePreview,
  validateEdits,
  type ClauseEdit,
  type ContractTemplateDto,
} from '@/features/contracts'
import { AdminCard } from '@/shared/ui/admin-card'
import { Button } from '@/shared/ui/button'

const INPUT_CLASS =
  'mt-1 min-h-11 w-full rounded-lg border border-border bg-surface p-2 text-xs'

type Props = {
  template: ContractTemplateDto
  onPublished: (next: ContractTemplateDto) => void | Promise<void>
}

export function TemplateClausesEditor({
  template,
  onPublished,
}: Props): React.ReactElement {
  const [editing, setEditing] = React.useState(false)
  const [preview, setPreview] = React.useState(false)
  const [edits, setEdits] = React.useState<Record<number, ClauseEdit>>({})
  const [reviewReference, setReviewReference] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)

  const hasEditableClause = template.clauses.some(clause => !clause.protected)
  const changed = countChangedClauses(template, edits)
  const problems = validateEdits(template, edits)
  const canPublish =
    editing &&
    changed > 0 &&
    problems.length === 0 &&
    reviewReference.trim().length > 0 &&
    !busy

  const startEditing = (): void => {
    setEdits({})
    setReviewReference('')
    setError(null)
    setNotice(null)
    setEditing(true)
  }

  const cancelEditing = (): void => {
    setEdits({})
    setEditing(false)
    setError(null)
  }

  const patchEdit = (number: number, patch: Partial<ClauseEdit>): void => {
    const clause = template.clauses.find(item => item.number === number)
    if (!clause) return
    setEdits(current => {
      const base = current[number] ?? {
        heading: clause.heading,
        content: clause.content ?? '',
      }
      return { ...current, [number]: { ...base, ...patch } }
    })
  }

  const publish = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const next = await publishContractTemplateRelease(
        template.templateKey,
        buildReleasePayload(template, edits, reviewReference)
      )
      setEdits({})
      setEditing(false)
      setNotice(
        `Đã phát hành v${next.version}. Chỉ hợp đồng tạo sau thời điểm này dùng bản mới.`
      )
      await onPublished(next)
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : 'Không phát hành được mẫu hợp đồng.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminCard className="space-y-3 p-4" data-testid="template-clauses">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-fg">
          Điều khoản hợp đồng ({template.clauses.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            className="min-h-11"
            onClick={() => setPreview(value => !value)}
          >
            {preview ? 'Xem nội dung gốc' : 'Xem trước với dữ liệu mẫu'}
          </Button>
          {editing ? (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              onClick={cancelEditing}
              disabled={busy}
            >
              Hủy chỉnh sửa
            </Button>
          ) : hasEditableClause ? (
            <Button type="button" className="min-h-11" onClick={startEditing}>
              Chỉnh sửa
            </Button>
          ) : null}
        </div>
      </div>

      {template.clauses.length > 0 && !hasEditableClause ? (
        <p className="text-xs text-muted" data-testid="clauses-locked-note">
          Toàn bộ điều khoản là điều khoản pháp lý bắt buộc nên không sửa được.
          Để bật/tắt phần hiển thị trong hợp đồng, dùng tab Bố cục.
        </p>
      ) : null}

      {template.clauses.length === 0 ? (
        <p className="text-xs text-muted">Mẫu này chưa có điều khoản.</p>
      ) : (
        <ol className="space-y-3" data-testid="clause-list">
          {template.clauses.map(clause => {
            const edit = edits[clause.number]
            const heading = edit?.heading ?? clause.heading
            const content = edit?.content ?? clause.content ?? ''
            const isEdited = clauseChange(clause, edit) === 'edited'
            const editable = editing && !clause.protected
            return (
              <li
                key={clause.id ?? clause.number}
                className="space-y-1 rounded-lg border border-border p-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 text-muted">
                  <span className="font-semibold text-fg">
                    Điều {clause.number}
                  </span>
                  {clause.protected ? (
                    <span>· Điều khoản pháp lý bắt buộc, không sửa được</span>
                  ) : null}
                  {isEdited ? <span>· Đã chỉnh sửa</span> : null}
                  {clause.citationIds.length > 0 ? (
                    <span>· Căn cứ: {clause.citationIds.join(', ')}</span>
                  ) : null}
                </div>
                {editable ? (
                  <>
                    <label className="block text-muted">
                      Tiêu đề điều {clause.number}
                      <input
                        className={INPUT_CLASS}
                        value={heading}
                        onChange={event =>
                          patchEdit(clause.number, {
                            heading: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="block text-muted">
                      Nội dung điều {clause.number}
                      <textarea
                        className={INPUT_CLASS}
                        rows={5}
                        value={content}
                        onChange={event =>
                          patchEdit(clause.number, {
                            content: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-fg">{heading}</p>
                    <p className="whitespace-pre-wrap text-fg">
                      {preview
                        ? renderTemplatePreview(content, SAMPLE_TEMPLATE_VALUES)
                        : content}
                    </p>
                  </>
                )}
              </li>
            )
          })}
        </ol>
      )}

      {editing ? (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-xs text-muted">
            Biến cho phép: {template.allowedVariables.join(', ') || '—'}. Phát
            hành sẽ tạo phiên bản mới (v{template.version + 1}); hợp đồng đã tạo
            giữ nguyên phiên bản cũ.
          </p>
          <label className="block text-xs text-muted">
            Tham chiếu rà soát pháp lý (bắt buộc)
            <input
              className={INPUT_CLASS}
              value={reviewReference}
              onChange={event => setReviewReference(event.target.value)}
              placeholder="Ví dụ: Ý kiến luật sư ngày 18/11/2026"
            />
          </label>
          {problems.length > 0 ? (
            <ul role="alert" className="space-y-1 text-xs text-danger">
              {problems.map(problem => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          ) : null}
          <Button
            type="button"
            className="min-h-11"
            onClick={() => void publish()}
            disabled={!canPublish}
          >
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Phát hành phiên bản mới ({changed} điều đã sửa)
          </Button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-xs text-fg">
          {notice}
        </p>
      ) : null}
    </AdminCard>
  )
}
