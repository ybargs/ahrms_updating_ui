import { describe, expect, it } from 'vitest'
import { ActivityList } from '@/components/ahrms/lists'
import { render } from '../helpers/render'

describe('ActivityList', () => {
  it('reads naturally for sign-ins and password changes', () => {
    const base = { entityType: 'users', entityId: '1', loggedAt: '2026-12-14 10:00:00', details: null, actorName: 'Maria Teresa Villanueva' }
    const { text } = render(
      <ActivityList
        items={[
          { ...base, logId: 1, action: 'LOGIN' },
          { ...base, logId: 2, action: 'PASSWORD_CHANGED' },
          { ...base, logId: 3, action: 'UPDATE' },
        ]}
      />,
    )
    expect(text).toContain('Maria Teresa Villanueva signed in')
    expect(text).not.toContain('signed in account')
    expect(text).not.toContain('changed password account')
    expect(text).toContain('updated account')
  })
})
