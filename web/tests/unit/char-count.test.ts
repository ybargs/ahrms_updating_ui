import { describe, expect, it } from 'vitest'
import { charCountStatus } from '@/components/ahrms/counted-textarea'

describe('charCountStatus', () => {
  it('asks for more characters while under the minimum', () => {
    expect(charCountStatus(5, { min: 20, max: 2000 })).toEqual({ text: '5 / 2,000 characters · 15 more needed', tone: 'short' })
  })
  it('reports the count once the minimum is met', () => {
    expect(charCountStatus(20, { min: 20, max: 2000 })).toEqual({ text: '20 / 2,000 characters', tone: 'ok' })
  })
  it('warns when close to the limit', () => {
    expect(charCountStatus(1950, { max: 2000 })).toEqual({ text: '1,950 / 2,000 characters · 50 left', tone: 'near' })
  })
  it('treats an empty optional field as fine', () => {
    expect(charCountStatus(0, { max: 500 })).toEqual({ text: '0 / 500 characters', tone: 'ok' })
  })
})
