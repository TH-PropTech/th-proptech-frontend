const RENT_PATTERN = /^Rent (\d{4})-(\d{2})$/
const MISSING_LABEL = 'Chưa cập nhật'

/** Maps backend `Rent YYYY-MM` descriptions to Vietnamese; other text passes through. */
export function formatPaymentDescription(
  description: string | null | undefined
): string {
  const text = description?.trim()
  if (!text) return MISSING_LABEL
  const match = RENT_PATTERN.exec(text)
  if (!match) return text
  const [, year, month] = match
  const monthNumber = Number(month)
  if (monthNumber < 1 || monthNumber > 12) return 'Tiền thuê'
  return `Tiền thuê tháng ${month}/${year}`
}
