import type { ReactElement } from 'react'
import type { ContractIntegrityResult } from '../api/contracts-api'

type LayerKey = 'offChain' | 'artifact' | 'onChain'
type Tone = 'success' | 'danger' | 'warning'

/** Phần kết quả `GET /contracts/:id/verify` cần để hiển thị; trạng thái lạ coi như không kiểm tra được. */
export interface IntegrityLayersResultData {
  verificationStatus?: string | null | undefined
  layers?:
    | Record<
        LayerKey,
        {
          status: string
          hash?: string | null | undefined
          reason?: string | null | undefined
        }
      >
    | undefined
  signatureIntegrity?: ContractIntegrityResult['signatureIntegrity']
  padesSignatures?: Array<{ valid: boolean }> | undefined
}

const LAYERS: ReadonlyArray<readonly [LayerKey, string]> = [
  ['offChain', 'Lớp 1 · Dữ liệu hợp đồng'],
  ['artifact', 'Lớp 2 · Tệp PDF'],
  ['onChain', 'Lớp 3 · Sổ cái'],
]

const NOT_CHECKED = 'Không kiểm tra được'

function layerView(status: string | undefined): { label: string; tone: Tone } {
  switch (status) {
    case 'valid':
    case 'verified':
      return { label: 'Khớp', tone: 'success' }
    case 'mismatch':
    case 'invalid':
      return { label: 'Không khớp', tone: 'danger' }
    case 'not-recorded':
      return { label: 'Chưa ghi nhận', tone: 'warning' }
    default:
      return { label: NOT_CHECKED, tone: 'warning' }
  }
}

function overallView(status: string | null | undefined): {
  label: string
  tone: Tone
} {
  switch (status) {
    case 'valid':
      return { label: 'Toàn vẹn', tone: 'success' }
    case 'invalid':
      return { label: 'Phát hiện sai lệch', tone: 'danger' }
    case 'not-recorded':
      return { label: 'Chưa lưu vết', tone: 'warning' }
    default:
      return { label: NOT_CHECKED, tone: 'warning' }
  }
}

function signatureView(result: IntegrityLayersResultData): {
  label: string
  tone: Tone
} {
  const signatures = result.padesSignatures ?? []
  const validCount = signatures.filter(item => item.valid).length
  if (result.signatureIntegrity === 'valid') {
    return { label: `Hợp lệ (${validCount} chữ ký hợp lệ)`, tone: 'success' }
  }
  if (result.signatureIntegrity === 'invalid') {
    return {
      label: `Không hợp lệ (${validCount}/${signatures.length} chữ ký hợp lệ)`,
      tone: 'danger',
    }
  }
  return { label: `${NOT_CHECKED} (chưa có bản ký số)`, tone: 'warning' }
}

const TONE_CLASS: Record<Tone, string> = {
  success: 'text-[var(--success)]',
  danger: 'text-[var(--danger)]',
  warning: 'text-[var(--warning)]',
}

export function IntegrityLayersResult({
  result,
}: {
  result: IntegrityLayersResultData
}): ReactElement {
  const overall = overallView(result.verificationStatus)
  const signature = signatureView(result)
  return (
    <section
      data-testid="integrity-layers"
      className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[11px]"
    >
      <div className="flex items-center justify-between gap-2">
        <h5 className="font-semibold uppercase tracking-wide text-[var(--muted)]">
          Ba lớp xác minh
        </h5>
        <span
          data-testid="integrity-overall"
          className={`font-semibold ${TONE_CLASS[overall.tone]}`}
        >
          {overall.label}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {LAYERS.map(([key, label]) => {
          const layer = result.layers?.[key]
          const view = layerView(layer?.status)
          return (
            <div
              key={key}
              className="rounded border border-[var(--border)] p-2"
            >
              <div className="font-semibold text-[var(--fg)]">{label}</div>
              <div
                data-testid={`integrity-layer-${key}`}
                className={`mt-1 font-semibold ${TONE_CLASS[view.tone]}`}
              >
                {view.label}
              </div>
              {layer?.reason ? (
                <p className="mt-1 break-all font-mono text-[var(--muted)]">
                  {layer.reason}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] p-2">
        <span className="font-semibold text-[var(--fg)]">
          Chữ ký số PAdES (trong Lớp 2)
        </span>
        <span
          data-testid="integrity-signatures"
          className={`font-semibold ${TONE_CLASS[signature.tone]}`}
        >
          {signature.label}
        </span>
      </div>
    </section>
  )
}
