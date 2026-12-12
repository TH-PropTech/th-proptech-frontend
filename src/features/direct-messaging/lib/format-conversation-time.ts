function toLocalDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Định dạng thời gian ngắn cho danh sách hội thoại (`HH:mm`, `Hôm qua`, hoặc `dd/MM`). */
export function formatConversationTime(
  iso: string | null | undefined,
  now: Date = new Date()
): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const dayKey = toLocalDayKey(date)
  if (dayKey === toLocalDayKey(now)) {
    const hh = String(date.getHours()).padStart(2, '0')
    const mm = String(date.getMinutes()).padStart(2, '0')
    return `${hh}:${mm}`
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (dayKey === toLocalDayKey(yesterday)) return 'Hôm qua'

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}`
}
