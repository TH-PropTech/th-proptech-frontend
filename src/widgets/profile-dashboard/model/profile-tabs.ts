export type ProfileRole = 'tenant' | 'landlord'

/** Tab mở được cho mọi vai trò. */
const SHARED_TABS = [
  'appointments',
  'rental-applications',
  'saved-searches',
  'rental-needs',
  'wallet',
  'safety-reports',
  'security',
] as const

/** Tab chỉ có trong menu của chủ nhà. */
const LANDLORD_ONLY_TABS = ['listings', 'maintenance'] as const

export type ProfileTab =
  | (typeof SHARED_TABS)[number]
  | (typeof LANDLORD_ONLY_TABS)[number]

export const DEFAULT_PROFILE_TAB: ProfileTab = 'rental-applications'

function isSharedTab(value: string): value is (typeof SHARED_TABS)[number] {
  return (SHARED_TABS as readonly string[]).includes(value)
}

function isLandlordOnlyTab(
  value: string
): value is (typeof LANDLORD_ONLY_TABS)[number] {
  return (LANDLORD_ONLY_TABS as readonly string[]).includes(value)
}

/** Link cũ `/profile?tab=landlord-applications` (contract-workspace) trỏ tới tab đơn thuê. */
const LEGACY_TAB_ALIASES: Record<string, ProfileTab> = {
  'landlord-applications': 'rental-applications',
}

/** Giá trị tab không hợp lệ, đã bỏ (`progress`, `bills`, `blockchain`) hoặc sai vai trò rơi về tab mặc định. */
export function resolveProfileTab(
  value: string | null | undefined,
  role: ProfileRole
): ProfileTab {
  if (!value) return DEFAULT_PROFILE_TAB
  const tab = LEGACY_TAB_ALIASES[value] ?? value
  if (isSharedTab(tab)) return tab
  if (role === 'landlord' && isLandlordOnlyTab(tab)) return tab
  return DEFAULT_PROFILE_TAB
}
