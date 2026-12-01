'use client'

import * as React from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileSignature,
  FileText,
  Users,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import {
  createTerminationRequest,
  type CreateTerminationInput,
  type TerminationGround,
  type TerminationMode,
} from '../api/termination'
import {
  earliestUnilateralDate,
  formatTerminationDate,
  formatTerminationGround,
  getTerminationModeLabel,
  TERMINATION_MIN_NOTICE_DAYS,
  TERMINATION_NO_GROUND_CODE,
  TERMINATION_NOTE_MAX,
  toDateInputValue,
} from '../lib/termination-labels'
import {
  CANCEL_VS_TERMINATE_BASIS,
  TERMINATE_NOT_CANCEL_WARNING,
} from '../lib/cancel-vs-terminate-copy'
import { describeTerminationError } from '../model/use-contract-termination'

export interface TerminationWizardProps {
  isOpen: boolean
  onClose: () => void
  contractId: string
  contractEndDate?: string | null
  terminationNoticeDays?: number | null
  grounds?: TerminationGround[]
  /** Chưa có tiền đặt cọc (đã ký đủ nhưng chưa cọc): không có chuyện mất hay đền cọc. */
  depositRecorded?: boolean
  onSubmit?: (input: CreateTerminationInput) => Promise<boolean>
  isSubmitting?: boolean
  onSuccess?: () => void
}

type WizardStep = 1 | 2 | 3

function TerminationWizardForm({
  isOpen,
  onClose,
  contractId,
  contractEndDate,
  terminationNoticeDays,
  grounds: passedGrounds,
  depositRecorded = true,
  onSubmit,
  isSubmitting: externalSubmitting,
  onSuccess,
}: TerminationWizardProps) {
  const today = React.useMemo(() => new Date(), [])
  const todayStr = React.useMemo(() => toDateInputValue(today), [today])
  const noticeDays = terminationNoticeDays ?? TERMINATION_MIN_NOTICE_DAYS
  const minUnilateralDate = React.useMemo(
    () => earliestUnilateralDate(today, noticeDays),
    [today, noticeDays]
  )
  const maxAgreementDate = React.useMemo(
    () =>
      contractEndDate ? toDateInputValue(new Date(contractEndDate)) : undefined,
    [contractEndDate]
  )

  const [step, setStep] = React.useState<WizardStep>(1)
  const [mode, setMode] = React.useState<TerminationMode>('agreement')
  const [groundCode, setGroundCode] = React.useState<string>('MUTUAL')
  const [reason, setReason] = React.useState<string>('')
  const [effectiveDate, setEffectiveDate] = React.useState<string>(todayStr)
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  )
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [internalSubmitting, setInternalSubmitting] = React.useState(false)

  const isSubmitting = externalSubmitting ?? internalSubmitting

  // Danh sách căn cứ do server quyết định theo vai (chủ nhà không có "không nêu căn cứ",
  // Điều 172 khoản 1); client không tự thêm.
  const groundsList = React.useMemo<TerminationGround[]>(
    () => (passedGrounds ?? []).filter(g => g.code !== 'MUTUAL'),
    [passedGrounds]
  )
  const offersNoGround = groundsList.some(
    g => g.code === TERMINATION_NO_GROUND_CODE
  )

  if (!isOpen) return null

  // Adjust defaults when mode switches
  const handleSelectMode = (newMode: TerminationMode) => {
    setMode(newMode)
    setValidationError(null)
    if (newMode === 'agreement') {
      setGroundCode('MUTUAL')
      setEffectiveDate(todayStr)
    } else {
      const defaultGround = groundsList[0]?.code ?? TERMINATION_NO_GROUND_CODE
      setGroundCode(defaultGround)
      setEffectiveDate(minUnilateralDate)
    }
  }

  const handleStep1Next = () => {
    setStep(2)
  }

  const handleStep2Next = () => {
    setValidationError(null)

    if (!reason.trim()) {
      setValidationError('Vui lòng nhập lý do chấm dứt hợp đồng.')
      return
    }

    if (reason.length > TERMINATION_NOTE_MAX) {
      setValidationError(
        `Lý do không được vượt quá ${TERMINATION_NOTE_MAX} ký tự.`
      )
      return
    }

    if (!effectiveDate) {
      setValidationError('Vui lòng chọn ngày hiệu lực chấm dứt.')
      return
    }

    if (mode === 'unilateral') {
      if (effectiveDate < minUnilateralDate) {
        setValidationError(
          `Ngày chấm dứt quá sớm so với thời hạn báo trước tối thiểu (${noticeDays} ngày). Ngày sớm nhất có thể chọn là ${formatTerminationDate(
            minUnilateralDate
          )}.`
        )
        return
      }
    } else {
      if (effectiveDate < todayStr) {
        setValidationError('Ngày hiệu lực không được sớm hơn hôm nay.')
        return
      }
      if (maxAgreementDate && effectiveDate > maxAgreementDate) {
        setValidationError(
          `Ngày hiệu lực không được muộn hơn ngày kết thúc hợp đồng (${formatTerminationDate(
            maxAgreementDate
          )}).`
        )
        return
      }
    }

    setStep(3)
  }

  const handleSubmit = async () => {
    setSubmitError(null)
    setInternalSubmitting(true)

    const idempotencyKey =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `term-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    const payload: CreateTerminationInput = {
      mode,
      groundCode: mode === 'agreement' ? 'MUTUAL' : groundCode,
      reason: reason.trim(),
      effectiveDate,
      idempotencyKey,
      confirmSignature: true,
    }

    try {
      if (onSubmit) {
        const ok = await onSubmit(payload)
        if (ok) {
          onSuccess?.()
          onClose()
        } else {
          setSubmitError(
            'Không thực hiện được. Vui lòng kiểm tra lại thông tin.'
          )
        }
      } else {
        await createTerminationRequest(contractId, payload)
        onSuccess?.()
        onClose()
      }
    } catch (cause: unknown) {
      setSubmitError(describeTerminationError(cause))
    } finally {
      setInternalSubmitting(false)
    }
  }

  const isNoGroundSelected =
    mode === 'unilateral' && groundCode === TERMINATION_NO_GROUND_CODE

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent
        data-testid="termination-wizard-dialog"
        className="max-h-[92dvh] w-[calc(100vw-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6"
      >
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold text-[var(--fg)] flex items-center gap-2">
            <FileSignature className="w-5 h-5 text-[var(--primary)] shrink-0" />
            <span>Chấm dứt hợp đồng thuê</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-[var(--muted)]">
            Thực hiện chấm dứt hợp đồng theo đúng trình tự pháp luật quy định.
          </DialogDescription>
        </DialogHeader>

        {/* Stepper Header */}
        <div
          role="region"
          aria-label="Các bước chấm dứt"
          className="flex items-center justify-between border-b border-[var(--border)] pb-3 text-xs"
        >
          <div
            className={`flex items-center gap-1.5 font-semibold ${
              step === 1 ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step > 1
                  ? 'bg-[var(--primary)] text-white'
                  : step === 1
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--muted)] border border-[var(--border)]'
              }`}
            >
              1
            </span>
            <span>Cách thức</span>
          </div>

          <div className="h-px w-6 sm:w-12 bg-[var(--border)]" />

          <div
            className={`flex items-center gap-1.5 font-semibold ${
              step === 2 ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step > 2
                  ? 'bg-[var(--primary)] text-white'
                  : step === 2
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--muted)] border border-[var(--border)]'
              }`}
            >
              2
            </span>
            <span>Chi tiết & Ngày</span>
          </div>

          <div className="h-px w-6 sm:w-12 bg-[var(--border)]" />

          <div
            className={`flex items-center gap-1.5 font-semibold ${
              step === 3 ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                step === 3
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--surface-muted)] text-[var(--muted)] border border-[var(--border)]'
              }`}
            >
              3
            </span>
            <span>Xác nhận</span>
          </div>
        </div>

        {/* STEP 1: Chọn cách thức */}
        {step === 1 && (
          <div data-testid="wizard-step-1" className="space-y-4 py-2">
            <p
              data-testid="terminate-not-cancel-warning"
              className="rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/5 p-3 text-[11px] leading-relaxed text-[var(--fg)]"
            >
              {TERMINATE_NOT_CANCEL_WARNING} {CANCEL_VS_TERMINATE_BASIS}
            </p>
            <p className="text-xs text-[var(--fg)]">
              Vui lòng chọn hình thức chấm dứt phù hợp với tình huống của bạn:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="mode-agreement-button"
                onClick={() => handleSelectMode('agreement')}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col gap-2 min-h-11 ${
                  mode === 'agreement'
                    ? 'border-[var(--primary)] bg-[var(--surface)] ring-2 ring-[var(--primary)]/20 shadow-sm'
                    : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--muted)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-xs text-[var(--fg)]">
                    <Users className="w-4 h-4 text-[var(--primary)]" />
                    <span>Thỏa thuận chấm dứt</span>
                  </div>
                  {mode === 'agreement' && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
                  )}
                </div>
                <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                  Hai bên cùng đồng thuận chấm dứt hợp đồng trước hạn (Luật Nhà
                  ở 2023 Điều 171 khoản 2 điểm b). Yêu cầu bên còn lại xác nhận
                  đồng ý để có hiệu lực.
                </p>
              </button>

              <button
                type="button"
                data-testid="mode-unilateral-button"
                onClick={() => handleSelectMode('unilateral')}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col gap-2 min-h-11 ${
                  mode === 'unilateral'
                    ? 'border-[var(--primary)] bg-[var(--surface)] ring-2 ring-[var(--primary)]/20 shadow-sm'
                    : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--muted)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-xs text-[var(--fg)]">
                    <FileText className="w-4 h-4 text-[var(--warning)]" />
                    <span>Đơn phương chấm dứt</span>
                  </div>
                  {mode === 'unilateral' && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
                  )}
                </div>
                <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                  Chấm dứt hợp đồng theo quyền luật định khi có căn cứ hoặc theo
                  thông báo trước (Luật Nhà ở 2023 Điều 172). Yêu cầu thời hạn
                  báo trước tối thiểu ít nhất {noticeDays} ngày.
                </p>
              </button>
            </div>

            <div className="flex justify-end pt-3 border-t border-[var(--border)]">
              <Button
                type="button"
                data-testid="wizard-step-1-next"
                variant="primary"
                onClick={handleStep1Next}
                className="h-11 min-h-11 px-5 text-xs font-bold"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Căn cứ, lý do, ngày hiệu lực */}
        {step === 2 && (
          <div data-testid="wizard-step-2" className="space-y-4 py-2">
            {mode === 'agreement' ? (
              <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] space-y-1">
                <span className="text-[11px] font-semibold text-[var(--primary)] uppercase tracking-wider">
                  Căn cứ pháp lý
                </span>
                <p className="text-xs text-[var(--fg)] leading-relaxed">
                  Điểm b khoản 2 Điều 171 Luật Nhà ở 2023 — Hai bên thỏa thuận
                  chấm dứt hợp đồng thuê nhà ở.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="termination-ground-select"
                  className="block text-xs font-bold text-[var(--fg)]"
                >
                  Căn cứ chấm dứt{' '}
                  <span className="text-[var(--danger)]">*</span>
                </label>
                <select
                  id="termination-ground-select"
                  data-testid="termination-ground-select"
                  value={groundCode}
                  onChange={e => setGroundCode(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs text-[var(--fg)] min-h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
                >
                  {groundsList.map(g => (
                    <option key={g.code} value={g.code}>
                      {g.citation} — {g.description}
                    </option>
                  ))}
                </select>
                {!offersNoGround && (
                  <p
                    data-testid="termination-no-ground-hint"
                    className="text-[11px] text-[var(--muted)]"
                  >
                    Chưa có căn cứ theo luật? Hãy gửi đề nghị thỏa thuận chấm
                    dứt để hai bên tự thương lượng.
                  </p>
                )}
              </div>
            )}

            {/* Input Ngày hiệu lực */}
            <div className="space-y-1.5">
              <label
                htmlFor="termination-effective-date"
                className="block text-xs font-bold text-[var(--fg)]"
              >
                Ngày hiệu lực chấm dứt{' '}
                <span className="text-[var(--danger)]">*</span>
              </label>
              <div className="relative">
                <input
                  id="termination-effective-date"
                  data-testid="termination-effective-date"
                  type="date"
                  value={effectiveDate}
                  min={mode === 'unilateral' ? minUnilateralDate : todayStr}
                  max={mode === 'agreement' ? maxAgreementDate : undefined}
                  onChange={e => {
                    setEffectiveDate(e.target.value)
                    setValidationError(null)
                  }}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs text-[var(--fg)] min-h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
                />
              </div>
              <p className="text-[11px] text-[var(--muted)]">
                {mode === 'unilateral'
                  ? `Thời hạn báo trước tối thiểu ${noticeDays} ngày. Ngày sớm nhất có thể chọn là ${formatTerminationDate(
                      minUnilateralDate
                    )}.`
                  : maxAgreementDate
                    ? `Có thể chọn từ hôm nay đến ngày kết thúc hợp đồng (${formatTerminationDate(
                        maxAgreementDate
                      )}).`
                    : 'Có thể chọn ngày từ hôm nay trở đi.'}
              </p>
            </div>

            {/* Input Lý do */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="termination-reason-textarea"
                  className="block text-xs font-bold text-[var(--fg)]"
                >
                  Lý do chấm dứt <span className="text-[var(--danger)]">*</span>
                </label>
                <span className="text-[11px] text-[var(--muted)]">
                  {reason.length}/{TERMINATION_NOTE_MAX} ký tự
                </span>
              </div>
              <textarea
                id="termination-reason-textarea"
                data-testid="termination-reason-textarea"
                value={reason}
                maxLength={TERMINATION_NOTE_MAX}
                rows={4}
                placeholder="Nêu rõ lý do và hoàn cảnh chấm dứt hợp đồng..."
                onChange={e => {
                  setReason(e.target.value)
                  setValidationError(null)
                }}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
              />
            </div>

            {validationError && (
              <div
                role="alert"
                data-testid="wizard-validation-error"
                className="p-3 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] text-xs text-[var(--danger)] flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
              <Button
                type="button"
                data-testid="wizard-step-2-back"
                variant="outline"
                onClick={() => setStep(1)}
                className="h-11 min-h-11 px-4 text-xs font-semibold"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                <span>Quay lại</span>
              </Button>
              <Button
                type="button"
                data-testid="wizard-step-2-next"
                variant="primary"
                onClick={handleStep2Next}
                className="h-11 min-h-11 px-5 text-xs font-bold"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Xác nhận */}
        {step === 3 && (
          <div data-testid="wizard-step-3" className="space-y-4 py-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 space-y-3 text-xs">
              <h4 className="font-bold text-[var(--fg)] uppercase tracking-wider text-[11px]">
                Tóm tắt nội dung chấm dứt
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-[var(--muted)]">Hình thức:</span>{' '}
                  <span className="font-semibold text-[var(--fg)]">
                    {getTerminationModeLabel(mode)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">Ngày hiệu lực:</span>{' '}
                  <span className="font-semibold text-[var(--fg)]">
                    {formatTerminationDate(effectiveDate)}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[var(--muted)] block text-[11px]">
                  Căn cứ pháp lý:
                </span>
                <span className="font-semibold text-[var(--fg)] leading-relaxed block mt-0.5">
                  {formatTerminationGround(
                    mode === 'agreement' ? 'MUTUAL' : groundCode,
                    groundsList
                  )}
                </span>
              </div>

              <div>
                <span className="text-[var(--muted)] block text-[11px]">
                  Lý do:
                </span>
                <p className="mt-0.5 text-[var(--fg)] bg-[var(--surface)] p-2.5 rounded-lg border border-[var(--border)] leading-relaxed whitespace-pre-wrap">
                  {reason}
                </p>
              </div>
            </div>

            {/* Alert nếu không nêu căn cứ */}
            {isNoGroundSelected && (
              <div
                role="alert"
                data-testid="no-ground-warning"
                className="p-3.5 rounded-xl border border-[var(--warning)] bg-[var(--surface-muted)] text-xs text-[var(--fg)] space-y-1.5"
              >
                <div className="flex items-center gap-2 font-bold text-[var(--warning)]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Cảnh báo hậu quả pháp lý</span>
                </div>
                <p className="leading-relaxed text-[11px]">
                  {depositRecorded
                    ? 'Theo quy định tại khoản 2 Điều 328 và Điều 428 Bộ luật Dân sự 2015, việc đơn phương chấm dứt hợp đồng không nêu căn cứ luật định có thể dẫn đến việc mất khoản tiền đặt cọc hoặc phải chịu trách nhiệm bồi thường thiệt hại cho bên còn lại.'
                    : 'Hợp đồng đã được hai bên ký nên đã giao kết. Vì chưa có khoản tiền đặt cọc nên không có việc mất hay đền cọc (khoản 2 Điều 328), nhưng theo Điều 428 Bộ luật Dân sự 2015, việc đơn phương chấm dứt không nêu căn cứ luật định vẫn có thể phải bồi thường thiệt hại cho bên còn lại.'}
                </p>
              </div>
            )}

            <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] text-[var(--muted)] leading-relaxed flex items-start gap-2">
              <FileSignature className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              <span>
                Bằng việc bấm xác nhận, bạn xác nhận nội dung đề nghị/thông báo
                chấm dứt hợp đồng này. Văn bản sẽ được chuyển tới bên còn lại và
                lưu vết chống sửa đổi.
              </span>
            </div>

            {submitError && (
              <div
                role="alert"
                data-testid="wizard-submit-error"
                className="p-3 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] text-xs text-[var(--danger)] flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
              <Button
                type="button"
                data-testid="wizard-step-3-back"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setStep(2)}
                className="h-11 min-h-11 px-4 text-xs font-semibold"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                <span>Quay lại</span>
              </Button>
              <Button
                type="button"
                data-testid="termination-submit-button"
                variant="primary"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="h-11 min-h-11 px-5 text-xs font-bold"
              >
                <FileSignature className="w-4 h-4 mr-1.5" />
                <span>{isSubmitting ? 'Đang gửi...' : 'Xác nhận và gửi'}</span>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Gỡ hẳn form khi đóng để mở lại luôn bắt đầu từ bước 1, không giữ lựa chọn của lần trước. */
export function TerminationWizard(
  props: TerminationWizardProps
): React.ReactElement | null {
  return props.isOpen ? <TerminationWizardForm {...props} /> : null
}
