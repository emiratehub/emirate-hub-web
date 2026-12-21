import { describe, expect, it } from 'vitest'

import { readCmsEnv } from '../../../src/cms/env'

const good = {
  NODE_ENV: 'production',
  DATABASE_URL: 'mongodb://127.0.0.1:27018/example',
  PAYLOAD_SECRET: 'x'.repeat(32),
  SITE_URL: 'https://example.com/',
}

describe('readCmsEnv', () => {
  it('reads the settings and removes the slash after the site address', () => {
    expect(readCmsEnv(good)).toEqual({
      databaseUrl: good.DATABASE_URL,
      secret: good.PAYLOAD_SECRET,
      siteUrl: 'https://example.com',
    })
  })
  it.each(['', 'short', 'x'.repeat(31)])('refuses to run with secret "%s"', (PAYLOAD_SECRET) => {
    expect(() => readCmsEnv({ ...good, PAYLOAD_SECRET })).toThrow(/PAYLOAD_SECRET/)
  })
  it('refuses to run without a database address', () => {
    expect(() => readCmsEnv({ ...good, DATABASE_URL: '' })).toThrow(/DATABASE_URL/)
  })
  it('REQ-055 (Q101): a mongodb+srv address is accepted, now that the database driver checks it safely', () => {
    const DATABASE_URL = 'mongodb+srv://user:hunter2@cluster.example.com/site'
    expect(readCmsEnv({ ...good, DATABASE_URL }).databaseUrl).toBe(DATABASE_URL)
  })
  it.each(['postgres://user:hunter2@db.example.com/site', 'http://db.example.com', 'cluster.example.com'])(
    'REQ-055 (Q101): a non-mongodb address "%s" is still refused, without repeating it',
    (DATABASE_URL) => {
      const read = () => readCmsEnv({ ...good, DATABASE_URL })
      expect(read).toThrow(/DATABASE_URL must start with mongodb:\/\/ or mongodb\+srv:\/\//)
      expect(read).not.toThrow(/hunter2|db\.example|cluster\.example/)
    },
  )
  it('refuses to run in production without a site address', () => {
    expect(() => readCmsEnv({ ...good, SITE_URL: '' })).toThrow(/SITE_URL/)
  })
  it('uses the local address during development', () => {
    expect(readCmsEnv({ ...good, NODE_ENV: 'development', SITE_URL: '' }).siteUrl).toBe(
      'http://localhost:3000',
    )
  })
  it('never repeats a secret in its message', () => {
    expect(() => readCmsEnv({ ...good, PAYLOAD_SECRET: 'hunter2' })).not.toThrow(/hunter2/)
  })
})
