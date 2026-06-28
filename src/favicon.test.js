import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('document favicon', () => {
  it('declares an icon backed by a public asset', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    const iconHref = html.match(/<link[^>]+rel=["']icon["'][^>]+href=["']([^"']+)["']/i)?.[1]

    expect(iconHref).toBe('/favicon.svg')
    expect(existsSync(new URL('../public/favicon.svg', import.meta.url))).toBe(true)
  })
})
