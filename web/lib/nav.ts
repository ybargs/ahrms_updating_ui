import { can, type Permission } from '@/lib/permissions'

export type NavItem = { href: string; label: string; icon: string; permission?: Permission }

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/incidents', label: 'Incidents', icon: 'incidents' },
  { href: '/disputes', label: 'Disputes', icon: 'disputes', permission: 'viewDisputes' },
  { href: '/offenders', label: 'Offender registry', icon: 'offenders', permission: 'viewOffenders' },
  { href: '/offense-types', label: 'Offense types', icon: 'types', permission: 'viewOffenseTypes' },
  { href: '/audit', label: 'Audit log', icon: 'audit', permission: 'viewAudit' },
  { href: '/admin/users', label: 'Staff accounts', icon: 'users', permission: 'manageUsers' },
]

export function navFor(role: string) {
  return NAV.filter((item) => !item.permission || can(role, item.permission))
}
