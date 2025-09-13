import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as security from '@/lib/security'

describe('security utils', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('normalizeAddress checksums and validates', () => {
    expect(() => security.normalizeAddress('0x123')).toThrow()
    expect(security.normalizeAddress('0x0000000000000000000000000000000000000000')).toBe('0x0000000000000000000000000000000000000000')
  })

  it('rateLimit allows within capacity and limits beyond', () => {
    const key = 'test:key'
    let allowed = 0
    for (let i = 0; i < 10; i++) if (security.rateLimit(key, { capacity: 3, refillPerSec: 0 })) allowed++
    expect(allowed).toBe(3)
  })
})
