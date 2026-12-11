const RENT_PATTERN = /^Rent (\d{4})-(\d{2})$/
const PERIOD_PATTERN = /\b(\d{4})-(0[1-9]|1[0-2])\b/g
const MISSING_LABEL = 'Chưa cập nhật'

/** Maps backend `Rent YYYY-MM` descriptions to Vietnamese and normalizes `YYYY-MM` periods to `MM/YYYY`. */
export function formatPaymentDescription(
  description: string | null | undefined
): string {
  const text = description?.trim()
  if (!text) return MISSING_LABEL
  const match = RENT_PATTERN.exec(text)
  if (!match) return text.replace(PERIOD_PATTERN, '$2/$1')
  const [, year, month] = match
  const monthNumber = Number(month)
  if (monthNumber < 1 || monthNumber > 12) return 'Tiền thuê'
  return `Tiền thuê tháng ${month}/${year}`
}
