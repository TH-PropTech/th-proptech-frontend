'use client'

import { useState, type FormEvent, type ReactElement } from 'react'
import { ClipboardList, Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { formatDateTime } from '@/shared/lib/format-date-time'
import {
  MeterPhotoField,
  getMissingMeterPhotoErrors,
  type MeterPhotoErrors,
  type MeterPhotos,
} from '@/shared/ui/meter-photo-field'
import {
  UtilitySettlementNote,
  type UtilityRatesView,
} from '@/entities/legal-source'
import type {
  MoveOutHandover,
  MoveOutHandoverInput,
  MoveOutItemCondition,
} from '../api/move-out-types'
import { CONDITION_LABELS } from '../lib/move-out-labels'
import { FIELD_CLASS } from './note-action'

export interface MoveOutHandoverFormProps {
  busy: boolean
  /** Có bản trước: điền sẵn và nút là "Sửa biên bản". */
  initial?: MoveOutHandover | null
  /** Đơn giá điện nước trong hợp đồng, hiển thị cạnh ghi chú tính khi trả nhà. */
  utilityRates?: UtilityRatesView | undefined
  /** Thời điểm nhận nhà; ngày trả nhà không được trước ngày này. */
  moveInHandedOverAt?: string | undefined
  onSubmit: (input: MoveOutHandoverInput) => void
}

interface ItemDraft {
  name: string
  quantity: string
  condition: MoveOutItemCondition
  note: string
}

const MAX_ITEMS = 100
const CONDITIONS = Object.keys(CONDITION_LABELS) as MoveOutItemCondition[]
const METER_FIELDS = [
  { key: 'electricity', label: 'Chỉ số điện' },
  { key: 'water', label: 'Chỉ số nước' },
  { key: 'keyCount', label: 'Số chìa khóa trả lại' },
] as const
type MeterKey = (typeof METER_FIELDS)[number]['key']

const toLocalInput = (iso: string): string => {
  const date = new Date(iso)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Ngày trả nhà từ ngày nhận nhà tới hết hôm nay; backend kiểm lại theo ngày. */
const dayStart = (iso: string): string =>
  `${toLocalInput(iso).slice(0, 10)}T00:00`
const todayEnd = (): string =>
  `${toLocalInput(new Date().toISOString()).slice(0, 10)}T23:59`

const isNonNegative = (value: string): boolean =>
  value.trim() !== '' && Number(value) >= 0

export function MoveOutHandoverForm({
  busy,
  initial,
  utilityRates,
  moveInHandedOverAt,
  onSubmit,
}: MoveOutHandoverFormProps): ReactElement {
  const [handedBackAt, setHandedBackAt] = useState(
    initial ? toLocalInput(initial.handedBackAt) : ''
  )
  const [meters, setMeters] = useState<Record<MeterKey, string>>({
    electricity: String(initial?.meterReadings.electricity ?? ''),
    water: String(initial?.meterReadings.water ?? ''),
    keyCount: String(initial?.keyCount ?? ''),
  })
  const [items, setItems] = useState<ItemDraft[]>(
    (initial?.inventoryItems ?? []).map(item => ({
      name: item.name,
      quantity: String(item.quantity),
      condition: item.condition,
      note: item.note ?? '',
    }))
  )
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [photos, setPhotos] = useState<MeterPhotos>({
    electricity: initial?.meterPhotos?.electricity ?? [],
    water: initial?.meterPhotos?.water ?? [],
  })
  const [photoErrors, setPhotoErrors] = useState<MeterPhotoErrors>({})

  const updateItem = (index: number, patch: Partial<ItemDraft>): void =>
    setItems(current =>
      current.map((item, i) => (i === index ? { ...item, ...patch } : item))
    )

  const [formError, setFormError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const missing = getMissingMeterPhotoErrors(photos)
    setPhotoErrors(missing)
    const incomplete =
      !handedBackAt ||
      METER_FIELDS.some(field => !isNonNegative(meters[field.key])) ||
      items.some(item => !item.name.trim() || !isNonNegative(item.quantity))
    const outOfRange =
      Boolean(handedBackAt) &&
      ((moveInHandedOverAt && handedBackAt < dayStart(moveInHandedOverAt)) ||
        handedBackAt > todayEnd())
    setFormError(
      incomplete
        ? 'Vui lòng điền đủ các mục bắt buộc và nhập số hợp lệ.'
        : outOfRange
          ? 'Thời gian trả nhà phải sau lúc nhận nhà và không được ở tương lai.'
          : null
    )
    if (incomplete || outOfRange || Object.keys(missing).length > 0) return
    const trimmedNotes = notes.trim()
    onSubmit({
      handedBackAt: new Date(handedBackAt).toISOString(),
      electricity: Number(meters.electricity),
      water: Number(meters.water),
      meterPhotos: photos,
      keyCount: Number(meters.keyCount),
      inventoryItems: items.map(item => ({
        name: item.name.trim(),
        quantity: Number(item.quantity),
        condition: item.condition,
        ...(item.note.trim() ? { note: item.note.trim() } : {}),
      })),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    })
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-label="Biên bản trả nhà"
      className="grid gap-3 sm:grid-cols-2"
    >
      <label className="text-xs sm:col-span-2">
        Thời gian trả nhà
        <input
          type="datetime-local"
          min={moveInHandedOverAt ? dayStart(moveInHandedOverAt) : undefined}
          max={todayEnd()}
          value={handedBackAt}
          onChange={event => setHandedBackAt(event.target.value)}
          className={FIELD_CLASS}
        />
        {handedBackAt ? (
          <span className="text-[var(--muted)]">
            Đã chọn: {formatDateTime(handedBackAt)}
          </span>
        ) : null}
      </label>
      {METER_FIELDS.map(field => (
        <label key={field.key} className="text-xs">
          {field.label}
          <input
            required
            type="number"
            min="0"
            step="1"
            value={meters[field.key]}
            onChange={event =>
              setMeters(current => ({
                ...current,
                [field.key]: event.target.value,
              }))
            }
            className={FIELD_CLASS}
          />
        </label>
      ))}
      <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
        <MeterPhotoField
          id="move-out-photo-electricity"
          label="Ảnh công tơ điện"
          urls={photos.electricity}
          disabled={busy}
          error={photoErrors.electricity}
          onChange={urls => {
            setPhotos(current => ({ ...current, electricity: urls }))
            setPhotoErrors(current => ({ ...current, electricity: undefined }))
          }}
        />
        <MeterPhotoField
          id="move-out-photo-water"
          label="Ảnh công tơ nước"
          urls={photos.water}
          disabled={busy}
          error={photoErrors.water}
          onChange={urls => {
            setPhotos(current => ({ ...current, water: urls }))
            setPhotoErrors(current => ({ ...current, water: undefined }))
          }}
        />
      </div>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-xs font-semibold text-[var(--fg)]">
          Đồ đạc, thiết bị khi trả nhà
        </legend>
        {items.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            Chưa có thiết bị nào. Thêm từng món đối chiếu với biên bản nhận nhà.
          </p>
        ) : null}
        {items.map((item, index) => (
          <div
            key={index}
            data-testid="move-out-item-row"
            className="grid gap-2 rounded-lg border border-[var(--border)] p-2 sm:grid-cols-[2fr_1fr_1fr_2fr_auto]"
          >
            <label className="text-xs">
              Tên tài sản
              <input
                required
                maxLength={200}
                value={item.name}
                onChange={event =>
                  updateItem(index, { name: event.target.value })
                }
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs">
              Số lượng
              <input
                required
                type="number"
                min="1"
                step="1"
                value={item.quantity}
                onChange={event =>
                  updateItem(index, { quantity: event.target.value })
                }
                className={FIELD_CLASS}
              />
            </label>
            <label className="text-xs">
              Tình trạng
              <select
                value={item.condition}
                onChange={event =>
                  updateItem(index, {
                    condition: event.target.value as MoveOutItemCondition,
                  })
                }
                className={FIELD_CLASS}
              >
                {CONDITIONS.map(condition => (
                  <option key={condition} value={condition}>
                    {CONDITION_LABELS[condition]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              Ghi chú
              <input
                maxLength={500}
                value={item.note}
                onChange={event =>
                  updateItem(index, { note: event.target.value })
                }
                className={FIELD_CLASS}
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              aria-label={`Xóa dòng ${index + 1}`}
              className="min-h-11 self-end"
              onClick={() =>
                setItems(current => current.filter((_, i) => i !== index))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          className="min-h-11"
          disabled={items.length >= MAX_ITEMS}
          onClick={() =>
            setItems(current => [
              ...current,
              { name: '', quantity: '1', condition: 'good', note: '' },
            ])
          }
        >
          <Plus className="h-4 w-4" />
          Thêm thiết bị
        </Button>
      </fieldset>
      <label className="text-xs sm:col-span-2">
        Ghi chú chung
        <textarea
          maxLength={2000}
          value={notes}
          onChange={event => setNotes(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
      <UtilitySettlementNote rates={utilityRates} />
      {formError ? (
        <p role="alert" className="text-xs text-[var(--danger)] sm:col-span-2">
          {formError}
        </p>
      ) : null}
      <Button type="submit" disabled={busy} className="min-h-11 sm:col-span-2">
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ClipboardList className="h-4 w-4" />
        )}
        {initial ? 'Sửa biên bản trả nhà' : 'Lưu biên bản trả nhà'}
      </Button>
    </form>
  )
}
