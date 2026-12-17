import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { ALL_COUNTRIES } from '../../lib/countries'

import { expect, test } from '@playwright/test'

/**
 * REQ-066: every word a visitor can see or hear comes from Payload. The made-up website's published
 * content is in the saved copy (REQ-068), so any text on a page that isn't in the copy is written in code.
 */
const copyDir = path.resolve(process.env.CONTENT_COPY_DIR || 'content-copy')

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase()

// Ruling (Task 6): country names in the phone-code list are reference data, like the codes themselves.
const countries = new Set(ALL_COUNTRIES.map((country) => tidy(country.name)))

const strings: string[] = []
const collect = (value: unknown) => {
  if (typeof value === 'string') strings.push(tidy(value))
  else if (Array.isArray(value)) value.forEach(collect)
  else if (value && typeof value === 'object') Object.values(value).forEach(collect)
}
for (const file of readdirSync(copyDir).filter((f) => f.endsWith('.json') && f !== 'pictures.json')) {
  collect(JSON.parse(readFileSync(path.join(copyDir, file), 'utf8')))
}
// Numbers, dates, prices and punctuation are made from content, not written words.
const madeFromContent = (text: string) =>
  /^[\d\s.,:;/+\-–—()#%|•·→←↑↓▶◀×✓*&@'"!?“”‘’«»]*$/.test(text) || /^\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec) \d{4}$/.test(text)

// Longest first, so "sample call" is taken out before "call".
const pieces = [...new Set(strings)].filter((s) => s.length >= 2).sort((a, b) => b.length - a.length)
/** Content may be joined on the page ("Unit 1, Sample Tower", "Call +971…"): what's left must be punctuation or numbers. */
const inContent = (text: string) => {
  if (strings.some((s) => s.includes(text))) return true
  let rest = text
  for (const piece of pieces) if (rest.includes(piece)) rest = rest.split(piece).join(' ')
  return rest !== text && madeFromContent(rest.trim())
}
/** Every text on the page a visitor can see or a screen reader can say. */
const textsOn = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const found: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement
      if (!parent || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(parent.tagName)) continue
      if (parent.closest('[aria-hidden="true"]') && !parent.closest('option')) continue
      const text = node.textContent?.trim()
      if (text) found.push(text)
    }
    for (const el of Array.from(document.querySelectorAll('[alt], [aria-label], [title], [placeholder]'))) {
      for (const name of ['alt', 'aria-label', 'title', 'placeholder']) {
        const value = el.getAttribute(name)?.trim()
        if (value) found.push(value)
      }
    }
    return found
  })

// The words still in the code on the other pages move to Payload in Tasks 7 and 8 of Phase 4B.
const PAGES = ['/', '/about', '/privacy-policy', '/no-such-page']
const LATER = ['/services', '/services/company-setup', '/blog', '/blog/a-sample-guide']

for (const address of LATER) test.fixme(`REQ-066: ${address} shows no text written in the code`, () => {})

for (const address of PAGES) {
  test(`REQ-066: ${address} shows no text written in the code`, async ({ page }) => {
    await page.goto(address)
    await page.waitForLoadState('networkidle')
    const fixed = [...new Set((await textsOn(page)).map(tidy))].filter((t) => !madeFromContent(t) && !countries.has(t) && !inContent(t))
    expect(fixed).toEqual([])
  })
}
