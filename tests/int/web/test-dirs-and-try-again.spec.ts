import { readFileSync } from 'node:fs'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import TryAgain from '../../../components/common/TryAgain'
import playwrightConfig from '../../../playwright.config'
import { E2E_DIRS, withE2eDirs } from '../../e2e/dirs'

describe('browser tests keep to their own folders (#205)', () => {
  it('REQ-064: the seed, the build and the test server use .e2e/, unless a folder is already set', () => {
    expect(withE2eDirs({})).toMatchObject({ CONTENT_COPY_DIR: '.e2e/content-copy', MEDIA_DIR: '.e2e/media' })
    expect(withE2eDirs({ MEDIA_DIR: '/elsewhere' }).MEDIA_DIR).toBe('/elsewhere')
    // As in a copied .env.example, where the folders are left empty.
    expect(withE2eDirs({ CONTENT_COPY_DIR: '' }).CONTENT_COPY_DIR).toBe('.e2e/content-copy')
    const server = playwrightConfig.webServer as { env?: Record<string, string> }
    expect(server.env).toMatchObject(process.env.CONTENT_COPY_DIR ? {} : E2E_DIRS)
    expect(server.env?.MEDIA_DIR).toBeTruthy()
    // The seed sets them before Payload starts, and CI builds with them.
    const seed = readFileSync('tests/e2e/seed.ts', 'utf8')
    expect(seed.indexOf('withE2eDirs()')).toBeGreaterThan(0)
    expect(seed.indexOf('withE2eDirs()')).toBeLessThan(seed.indexOf("import('../../payload.config')"))
    expect(readFileSync('.github/workflows/ci.yml', 'utf8')).toContain('npm run e2e:build')
  })
})

describe('the try-again page (#205)', () => {
  it('REQ-015: in the admin it says the database is out of reach and nothing saved is lost', () => {
    const admin = renderToStaticMarkup(createElement(TryAgain, { forAdmin: true }))
    expect(admin).toContain("can&#x27;t reach its database")
    expect(admin).toContain('Nothing you saved is lost')
    expect(renderToStaticMarkup(createElement(TryAgain))).toContain('This page is not available right now.')
  })
})
