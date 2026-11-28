import type { Role } from './types'

/** UI mirror of the backend rules in accounts/permissions.py. The API enforces them regardless. */
export const can = {
  operateStock: (role?: Role) => role === 'admin' || role === 'technician',
  audit: (role?: Role) => role === 'admin' || role === 'auditor',
  manageUsers: (role?: Role) => role === 'admin',
}
