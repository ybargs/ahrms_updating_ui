import { describe, expect, it } from 'vitest'
import { navFor } from '@/lib/nav'

const hrefs = (role: string) => navFor(role).map((i) => i.href)

describe('navFor: each role sees only the pages its job needs', () => {
  it('gives administrators every page', () => {
    expect(hrefs('ADMIN')).toEqual(['/dashboard', '/incidents', '/disputes', '/offenders', '/offense-types', '/audit', '/admin/users'])
  })
  it('gives police the case, dispute and registry pages', () => {
    expect(hrefs('POLICE_OFFICER')).toEqual(['/dashboard', '/incidents', '/disputes', '/offenders', '/offense-types'])
  })
  it('keeps shelter staff to cases and offense types', () => {
    expect(hrefs('SHELTER_STAFF')).toEqual(['/dashboard', '/incidents', '/offense-types'])
  })
  it('keeps reviewers to cases, disputes and the audit log', () => {
    expect(hrefs('REVIEWER')).toEqual(['/dashboard', '/incidents', '/disputes', '/audit'])
  })
})
