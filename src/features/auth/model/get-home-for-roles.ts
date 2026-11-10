import type { Route } from 'next'

/** Trang chủ theo vai trò: admin > staff > còn lại. */
export function getHomeForRoles(roles: readonly string[]): Route {
  if (roles.includes('admin')) return '/admin' as Route
  if (roles.includes('staff')) return '/staff' as Route
  return '/' as Route
}
