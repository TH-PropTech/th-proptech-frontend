import type { ReactElement } from 'react'
import Link from 'next/link'
import { Scale } from 'lucide-react'
import type { ContractMoveOutFlow } from '../api/contracts-api'
import { EvidencePackageDownload } from './evidence-package-download'

export interface ContractDisputeCardProps {
  contractId: string
  moveOut?: ContractMoveOutFlow | null | undefined
  /** Gói bằng chứng chỉ có sau khi cả hai bên đã ký. */
  canDownloadEvidence: boolean
}

/**
 * Mục "Khiếu nại / Tranh chấp": sàn không phân xử. Gom trạng thái phản đối khi trả phòng
 * và gói bằng chứng có xác minh để các bên gửi cơ quan có thẩm quyền.
 */
export function ContractDisputeCard({
  contractId,
  moveOut,
  canDownloadEvidence,
}: ContractDisputeCardProps): ReactElement {
  const handoverDisputed = moveOut?.handoverStatus === 'disputed'
  const statementDisputed = moveOut?.statementStatus === 'disputed'

  return (
    <section
      data-testid="contract-dispute-card"
      aria-labelledby="contract-dispute-title"
      className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs"
    >
      <h3
        id="contract-dispute-title"
        className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]"
      >
        <Scale className="h-4 w-4" aria-hidden="true" />
        Khiếu nại / Tranh chấp
      </h3>

      {handoverDisputed || statementDisputed ? (
        <div
          role="status"
          className="space-y-1 rounded-lg border border-[var(--warning)] bg-[var(--surface-muted)] p-3"
        >
          {handoverDisputed ? (
            <p>Biên bản trả phòng đang bị phản đối.</p>
          ) : null}
          {statementDisputed ? (
            <p>Bảng quyết toán cọc đang bị phản đối.</p>
          ) : null}
          <Link
            href={`/contracts/${encodeURIComponent(contractId)}/steps/move-out`}
            className="font-semibold text-[var(--primary)] underline"
          >
            Xem bước trả phòng
          </Link>
        </div>
      ) : null}

      <ul className="list-inside list-disc space-y-1 leading-relaxed text-[var(--muted)]">
        <li>Trước khi ký: không đồng ý điều khoản thì hủy hợp đồng.</li>
        <li>
          Khi trả phòng: phản đối biên bản bàn giao hoặc bảng quyết toán cọc ở
          bước trả phòng.
        </li>
        <li>
          Tranh chấp khác: TH-PropTech không phân xử. Tải gói bằng chứng (hợp
          đồng đã ký, thanh toán, bàn giao, bảo trì, có mã băm để đối chiếu với
          bản lưu vết) để gửi hòa giải ở cơ sở, UBND phường hoặc Tòa án.
        </li>
      </ul>

      {canDownloadEvidence ? (
        <EvidencePackageDownload contractId={contractId} />
      ) : (
        <p className="text-[var(--muted)]">
          Gói bằng chứng có sau khi cả hai bên đã ký hợp đồng.
        </p>
      )}
    </section>
  )
}
