'use client'

import * as React from 'react'
import { FileText, Loader2, RefreshCw } from 'lucide-react'
import { getContractTemplateSamplePdf } from '@/features/contracts'
import { AdminCard } from '@/shared/ui/admin-card'

type Props = { templateKey: string; version: number }

/** Bản PDF của mẫu đang áp dụng, dựng bằng cùng bộ dựng PDF với hợp đồng thật (dữ liệu giả). */
export function TemplateSamplePdf({
  templateKey,
  version,
}: Props): React.ReactElement {
  const [url, setUrl] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    /* eslint-disable react-hooks/set-state-in-effect */
    setUrl(null)
    setError(null)
    setLoading(true)
    /* eslint-enable react-hooks/set-state-in-effect */
    getContractTemplateSamplePdf(templateKey, version)
      .then(blob => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(
          new Blob([blob], { type: 'application/pdf' })
        )
        setUrl(objectUrl)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(
          cause instanceof Error ? cause.message : 'Không tải được PDF mẫu.'
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [templateKey, version, attempt])

  return (
    <AdminCard className="space-y-3 p-4" data-testid="template-sample-pdf">
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 className="text-sm font-bold text-fg">
          Bản PDF mẫu (v{version}, dữ liệu minh họa)
        </h3>
      </div>
      {loading ? (
        <p className="flex items-center gap-2 text-xs text-muted" role="status">
          <Loader2 className="h-4 w-4 animate-spin" />
          Đang dựng PDF mẫu…
        </p>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-center gap-3 text-xs text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setAttempt(value => value + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-fg"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" /> Thử lại
          </button>
        </div>
      ) : null}
      {url ? (
        <iframe
          title={`PDF mẫu hợp đồng v${version}`}
          src={`${url}#view=FitH`}
          className="h-[80vh] w-full rounded-lg border border-border bg-white"
        />
      ) : null}
    </AdminCard>
  )
}
