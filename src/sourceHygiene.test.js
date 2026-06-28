import { readdirSync, readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const sourceRoot = new URL('.', import.meta.url)

function collectFiles(dirUrl) {
  return readdirSync(dirUrl, { withFileTypes: true }).flatMap(entry => {
    const childUrl = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, dirUrl)
    return entry.isDirectory() ? collectFiles(childUrl) : [childUrl]
  })
}

describe('source hygiene', () => {
  it('does not include demo secrets that mimic live key prefixes', () => {
    const keyPrefix = 's' + 'k-'
    const keyPattern = new RegExp(`['"]${keyPrefix}[A-Za-z0-9_-]{8,}['"]`)
    const sourceFiles = collectFiles(sourceRoot).filter(fileUrl => /\.(ts|tsx|js|jsx)$/.test(fileUrl.pathname))
    const offenders = sourceFiles
      .filter(fileUrl => keyPattern.test(readFileSync(fileUrl, 'utf8')))
      .map(fileUrl => relative(fileURLToPath(sourceRoot), fileURLToPath(fileUrl)))

    expect(offenders).toEqual([])
  })
})
