import type { ReactElement } from 'react'

/** Vai của người đối diện: tôi là khách thì họ là chủ nhà, và ngược lại. */
export function otherRoleLabel(myRole: 'tenant' | 'landlord'): string {
  return myRole === 'tenant' ? 'Chủ nhà' : 'Khách thuê'
}

export function RoleBadge({
  myRole,
}: {
  myRole: 'tenant' | 'landlord'
}): ReactElement {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
        myRole === 'tenant'
          ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
          : 'bg-[var(--surface-muted)] text-[var(--muted)]'
      }`}
    >
      {otherRoleLabel(myRole)}
    </span>
  )
}

export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?'
}
