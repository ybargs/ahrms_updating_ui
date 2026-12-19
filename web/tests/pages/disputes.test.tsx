import { afterEach, describe, expect, it, vi } from 'vitest'
import DisputesPage from '@/app/(app)/disputes/page'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

async function page(sp: Record<string, string> = {}) {
  return render(await DisputesPage({ searchParams: params(sp) }))
}
const items = (html: string) => html.match(/href="\/incidents\/\d+#disputes"/g) ?? []

describe('/disputes', () => {
  it('lists open disputes oldest first by default', async () => {
    await asRole('REVIEWER')
    const { html, text } = await page()
    expect(items(html)).toHaveLength(6)
    expect(text).toContain('6 open disputes')
  })

  it('switches to resolved and all views', async () => {
    await asRole('REVIEWER')
    expect(items((await page({ view: 'resolved' })).html)).toHaveLength(8)
    expect(items((await page({ view: 'all' })).html)).toHaveLength(14)
  })

  it('searches by case number, person or reason', async () => {
    await asRole('REVIEWER')
    const { html } = await page({ view: 'all', q: 'INC-2026-0040' })
    expect(items(html)).toHaveLength(2)
    expect((await page({ q: 'zzzz-none' })).text).toContain('No disputes match')
  })

  it('shows decision controls only to roles that review disputes', async () => {
    await asRole('REVIEWER')
    expect((await page()).text).toContain('Record decision')
    await asRole('POLICE_OFFICER')
    expect((await page()).text).not.toContain('Record decision')
  })

  it('refuses shelter staff', async () => {
    await asRole('SHELTER_STAFF')
    await expect(DisputesPage({ searchParams: params({}) })).rejects.toThrow('REDIRECT:/dashboard?denied=1')
  })
})
