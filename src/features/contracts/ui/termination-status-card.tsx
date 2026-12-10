'use client'

import * as React from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  FileSignature,
  FileText,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  downloadTerminationPdf,
  type TerminationGround,
  type TerminationRequest,
} from '../api/termination'
import {
  daysUntil,
  formatTerminationDate,
  formatTerminationGround,
  getTerminationModeLabel,
  getTerminationResponseLabel,
  getTerminationRoleLabel,
  getTerminationStatusLabel,
  TERMINATION_NOTE_MAX,
} from '../lib/termination-labels'
import { describeTerminationError } from '../model/use-contract-termination'
import { HelpTip } from './help-tip'

export interface TerminationStatusCardProps {
  contractId: string
  request: TerminationRequest
  viewerRole?: 'tenant' | 'landlord'
  grounds?: TerminationGround[]
  onAccept?: (requestId: string) => Promise<boolean>
  onReject?: (requestId: string, note: string) => Promise<boolean>
  onCancel?: (requestId: string) => Promise<boolean>
  onAcknowledge?: (requestId: string) => Promise<boolean>
  onObject?: (requestId: string, note: string) => Promise<boolean>
  onDownloadPdf?: (requestId: string) => Promise<void>
  busy?: boolean
}

type DialogActionType = 'reject' | 'object' | null

export function TerminationStatusCard({
  contractId,
  request,
  viewerRole,
  grounds,
  onAccept,
  onReject,
  onCancel,
  onAcknowledge,
  onObject,
  onDownloadPdf,
  busy = false,
}: TerminationStatusCardProps) {
  const [dialogAction, setDialogAction] = React.useState<DialogActionType>(null)
  const [noteText, setNoteText] = React.useState('')
  const [noteError, setNoteError] = React.useState<string | null>(null)
  const [isSubmittingNote, setIsSubmittingNote] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [actionError, setActionError] = React.useState<string | null>(null)

  const isInitiator = viewerRole === request.initiatorRole
  const isCounterparty = viewerRole && !isInitiator
  const isPendingAgreement =
    request.mode === 'agreement' && request.status === 'pending-counterparty'
  const isDeliveredUnilateral =
    request.mode === 'unilateral' && request.status === 'delivered'

  const daysRemaining = React.useMemo(
    () => daysUntil(request.effectiveDate, new Date()),
    [request.effectiveDate]
  )

  const handleDownload = async () => {
    setIsDownloading(true)
    setActionError(null)
    try {
      if (onDownloadPdf) {
        await onDownloadPdf(request._id)
      } else {
        const blob = await downloadTerminationPdf(contractId, request._id)
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `cham-dut-${request._id}.pdf`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
    } catch (cause: unknown) {
      setActionError(
        describeTerminationError(cause, 'Không thể tải tệp PDF văn bản.')
      )
    } finally {
      setIsDownloading(false)
    }
  }

  const handleOpenNoteDialog = (type: 'reject' | 'object') => {
    setDialogAction(type)
    setNoteText('')
    setNoteError(null)
    setActionError(null)
  }

  const handleSubmitNote = async () => {
    if (!noteText.trim()) {
      setNoteError('Vui lòng nhập lý do / ghi chú.')
      return
    }

    if (noteText.length > TERMINATION_NOTE_MAX) {
      setNoteError(`Ghi chú không được vượt quá ${TERMINATION_NOTE_MAX} ký tự.`)
      return
    }

    setIsSubmittingNote(true)
    setNoteError(null)

    try {
      let success = false
      if (dialogAction === 'reject' && onReject) {
        success = await onReject(request._id, noteText.trim())
      } else if (dialogAction === 'object' && onObject) {
        success = await onObject(request._id, noteText.trim())
      }

      if (success) {
        setDialogAction(null)
      } else {
        setNoteError('Không thể thực hiện thao tác. Vui lòng thử lại.')
      }
    } catch (cause: unknown) {
      setNoteError(describeTerminationError(cause))
    } finally {
      setIsSubmittingNote(false)
    }
  }

  const handleDirectAction = async (action: () => Promise<boolean>) => {
    setActionError(null)
    try {
      const ok = await action()
      if (!ok) {
        setActionError('Không thể thực hiện thao tác. Vui lòng thử lại.')
      }
    } catch (cause: unknown) {
      setActionError(describeTerminationError(cause))
    }
  }

  return (
    <div
      data-testid="termination-status-card"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--surface-muted)] text-[var(--primary)] border border-[var(--border)] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-bold text-[var(--fg)]">
                {getTerminationModeLabel(request.mode)}
              </h3>
              <HelpTip term="termination" />
              <Badge
                variant="outline"
                className="text-[11px] font-bold text-[var(--primary)] bg-[var(--surface-muted)]"
              >
                {getTerminationStatusLabel(
                  request.status,
                  request.initiatorRole
                )}
              </Badge>
            </div>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              Người gửi:{' '}
              <span className="font-semibold text-[var(--fg)]">
                {getTerminationRoleLabel(request.initiatorRole)}
              </span>
            </p>
          </div>
        </div>

        {/* PDF Download Button */}
        <Button
          type="button"
          data-testid="termination-download-pdf-btn"
          variant="outline"
          disabled={busy || isDownloading}
          onClick={handleDownload}
          className="h-10 min-h-10 px-3 text-xs font-semibold shrink-0"
        >
          <Download className="w-4 h-4 mr-1.5" />
          <span>{isDownloading ? 'Đang tải...' : 'Tải bản PDF'}</span>
        </Button>
      </div>

      {/* Main Details */}
      <div className="grid grid-cols-1 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] space-y-1">
          <span className="text-[11px] font-semibold text-[var(--muted)] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Ngày hiệu lực chấm dứt</span>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-[var(--fg)]">
              {formatTerminationDate(request.effectiveDate)}
            </span>
            <span className="text-[11px] text-[var(--muted)]">
              {request.status === 'effective'
                ? '(Đã chấm dứt)'
                : daysRemaining === 0
                  ? '(Hôm nay)'
                  : `(Còn ${daysRemaining} ngày)`}
            </span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] space-y-1">
          <span className="text-[11px] font-semibold text-[var(--muted)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Căn cứ pháp lý</span>
          </span>
          <p
            data-testid="termination-ground-text"
            className="text-[11px] font-medium text-[var(--fg)] leading-relaxed"
          >
            {formatTerminationGround(request.groundCode, grounds)}
          </p>
        </div>
      </div>

      {/* Reason */}
      <div className="space-y-1 text-xs">
        <span className="text-[11px] font-semibold text-[var(--muted)]">
          Lý do chấm dứt:
        </span>
        <p
          data-testid="termination-reason-text"
          className="text-xs text-[var(--fg)] bg-[var(--surface-muted)] p-3 rounded-lg border border-[var(--border)] leading-relaxed whitespace-pre-wrap"
        >
          {request.reason}
        </p>
      </div>

      {/* Counterparty Response Display */}
      {request.response && (
        <div
          data-testid="termination-response-box"
          className={`p-3.5 rounded-xl border text-xs space-y-2 ${
            request.response.kind === 'objection' ||
            request.response.kind === 'rejected'
              ? 'border-[var(--danger)]/30 bg-[var(--danger)]/5'
              : 'border-[var(--primary)]/30 bg-[var(--primary)]/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-xs text-[var(--fg)]">
              {request.response.kind === 'objection' ||
              request.response.kind === 'rejected' ? (
                <AlertCircle className="w-4 h-4 text-[var(--danger)] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0" />
              )}
              <span>
                Phản hồi: {getTerminationResponseLabel(request.response.kind)}
              </span>
            </div>
            <span className="text-[11px] text-[var(--muted)] flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(request.response.at).toLocaleDateString('vi-VN')}
            </span>
          </div>

          {request.response.note && (
            <p className="text-[11px] text-[var(--fg)] leading-relaxed bg-[var(--surface)] p-2.5 rounded-lg border border-[var(--border)]">
              {request.response.note}
            </p>
          )}
        </div>
      )}

      {/* Action Error Banner */}
      {actionError && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] text-xs text-[var(--danger)] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Action Buttons based on Role & Status */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        {/* Counterparty in pending agreement */}
        {isPendingAgreement && isCounterparty && (
          <>
            <Button
              type="button"
              data-testid="termination-accept-btn"
              variant="primary"
              disabled={busy}
              onClick={() =>
                onAccept && handleDirectAction(() => onAccept(request._id))
              }
              className="h-11 min-h-11 px-5 text-xs font-bold shadow hover:scale-[1.01] transition-transform"
            >
              <FileSignature className="w-4 h-4 mr-1.5" />
              <span>Đồng ý chấm dứt</span>
            </Button>
            <Button
              type="button"
              data-testid="termination-reject-btn"
              variant="outline"
              disabled={busy}
              onClick={() => handleOpenNoteDialog('reject')}
              className="h-11 min-h-11 px-4 text-xs font-semibold text-[var(--danger)] border-[var(--danger)]/40 hover:bg-[var(--danger)]/10"
            >
              <XCircle className="w-4 h-4 mr-1.5" />
              <span>Từ chối</span>
            </Button>
          </>
        )}

        {/* Người gửi thu hồi khi bên kia chưa phản hồi: đề nghị đang chờ, hoặc thông báo chưa "đã nhận"/"phản đối" */}
        {isInitiator &&
          (isPendingAgreement ||
            (isDeliveredUnilateral && !request.response)) && (
            <Button
              type="button"
              data-testid="termination-cancel-btn"
              variant="outline"
              disabled={busy}
              onClick={() =>
                onCancel && handleDirectAction(() => onCancel(request._id))
              }
              className="h-11 min-h-11 px-4 text-xs font-semibold text-[var(--muted)] hover:text-[var(--danger)]"
            >
              <RotateCcw className="w-4 h-4 mr-1.5" />
              <span>
                {isPendingAgreement ? 'Rút lại đề nghị' : 'Rút lại thông báo'}
              </span>
            </Button>
          )}

        {/* Counterparty in delivered unilateral */}
        {isDeliveredUnilateral && isCounterparty && !request.response && (
          <>
            <Button
              type="button"
              data-testid="termination-ack-btn"
              variant="primary"
              disabled={busy}
              onClick={() =>
                onAcknowledge &&
                handleDirectAction(() => onAcknowledge(request._id))
              }
              className="h-11 min-h-11 px-4 text-xs font-bold"
            >
              <FileCheck className="w-4 h-4 mr-1.5" />
              <span>Đã nhận thông báo</span>
            </Button>
            <Button
              type="button"
              data-testid="termination-object-btn"
              variant="outline"
              disabled={busy}
              onClick={() => handleOpenNoteDialog('object')}
              className="h-11 min-h-11 px-4 text-xs font-semibold text-[var(--warning)] border-[var(--warning)]/50 hover:bg-[var(--warning)]/10"
            >
              <AlertTriangle className="w-4 h-4 mr-1.5" />
              <span>Phản đối thông báo</span>
            </Button>
          </>
        )}
      </div>

      {/* Technical Details (Collapsed by default, closed) */}
      <details
        data-testid="termination-technical-details"
        className="text-xs text-[var(--muted)] border-t border-[var(--border)] pt-3"
      >
        <summary className="cursor-pointer font-medium hover:text-[var(--fg)] select-none">
          Thông tin chi tiết
        </summary>
        <div className="mt-2.5 p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] font-mono text-[11px] space-y-1.5 break-all">
          <div>
            <span className="text-[var(--muted)]">Mã yêu cầu:</span>{' '}
            <span className="text-[var(--fg)]">{request._id}</span>
          </div>
          <div>
            <span className="text-[var(--muted)]">Mã căn cứ:</span>{' '}
            <span className="text-[var(--fg)]">{request.groundCode}</span>
          </div>
          <div>
            <span className="text-[var(--muted)]">Trạng thái:</span>{' '}
            <span className="text-[var(--fg)]">{request.status}</span>
          </div>
          <div>
            <span className="text-[var(--muted)]">Mã xác thực nội dung:</span>{' '}
            <span className="text-[var(--fg)]">{request.documentHash}</span>
          </div>
        </div>
      </details>

      {/* Note Dialog for Reject & Object */}
      <Dialog
        open={dialogAction !== null}
        onOpenChange={open => !open && setDialogAction(null)}
      >
        <DialogContent
          data-testid="termination-note-dialog"
          className="max-w-md p-4 sm:p-6 space-y-3"
        >
          <DialogHeader>
            <DialogTitle className="text-sm sm:text-base font-bold text-[var(--fg)]">
              {dialogAction === 'reject'
                ? 'Từ chối đề nghị chấm dứt'
                : 'Phản đối thông báo chấm dứt'}
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--muted)]">
              {dialogAction === 'reject'
                ? 'Vui lòng nêu rõ lý do bạn từ chối đề nghị thỏa thuận này.'
                : 'Ý kiến phản đối sẽ được lưu vào gói hồ sơ chứng cứ để phục vụ giải quyết tranh chấp (nếu có).'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-[var(--muted)]">
              <span>Lý do / Ý kiến:</span>
              <span>
                {noteText.length}/{TERMINATION_NOTE_MAX} ký tự
              </span>
            </div>
            <textarea
              data-testid="termination-note-textarea"
              rows={4}
              maxLength={TERMINATION_NOTE_MAX}
              value={noteText}
              onChange={e => {
                setNoteText(e.target.value)
                setNoteError(null)
              }}
              placeholder="Nhập nội dung phản hồi cụ thể..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs text-[var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
            />
          </div>

          {noteError && (
            <div
              role="alert"
              className="p-2.5 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] text-xs text-[var(--danger)] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{noteError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmittingNote}
              onClick={() => setDialogAction(null)}
              className="h-10 min-h-10 px-4 text-xs font-semibold"
            >
              Đóng
            </Button>
            <Button
              type="button"
              data-testid="termination-note-submit"
              variant={dialogAction === 'reject' ? 'danger' : 'primary'}
              disabled={isSubmittingNote}
              onClick={handleSubmitNote}
              className="h-10 min-h-10 px-4 text-xs font-bold"
            >
              {isSubmittingNote ? 'Đang gửi...' : 'Xác nhận gửi'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
