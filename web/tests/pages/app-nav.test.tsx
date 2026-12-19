import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Sidebar } from '@/components/ahrms/app-nav'
import { navFor } from '@/lib/nav'

describe('Sidebar', () => {
  it('links the signed-in person to the account page', () => {
    const html = renderToStaticMarkup(
      <Sidebar items={navFor('REVIEWER')} me={{ fullName: 'A B', roleLabel: 'Reviewer', organization: null, initials: 'AB' }} />,
    )
    expect(html).toContain('href="/account"')
    expect(html).not.toContain('/profile')
  })
})
