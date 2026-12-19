import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactElement } from 'react'

/** Renders an (awaited) server page and returns its markup and visible text with tags collapsed to spaces. */
export function render(el: ReactElement) {
  const html = renderToStaticMarkup(el)
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
  return { html, text }
}

export const params = <T extends object>(v: T) => Promise.resolve(v)
