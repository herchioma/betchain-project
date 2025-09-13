import { describe, it, expect } from 'vitest'
import { weiToEthString, parseEthToWei, formatTokenAmount } from '@/lib/conversions'

describe('conversions', () => {
  it('weiToEthString formats integers and fractions', () => {
    expect(weiToEthString(0n)).toBe('0')
    expect(weiToEthString(1n * 10n ** 18n)).toBe('1')
    expect(weiToEthString(15n * 10n ** 17n)).toBe('1.5')
    expect(weiToEthString(1234567890000000000n)).toBe('1.234567')
  })

  it('parseEthToWei parses valid strings', () => {
    expect(parseEthToWei('0')).toBe(0n)
    expect(parseEthToWei('1')).toBe(10n ** 18n)
    expect(parseEthToWei('1.5')).toBe(15n * 10n ** 17n)
    expect(parseEthToWei('0.000001')).toBe(1000000000000n)
  })

  it('parseEthToWei rejects invalid input', () => {
    expect(() => parseEthToWei('')).toThrow()
    expect(() => parseEthToWei('abc')).toThrow()
    expect(() => parseEthToWei('1.2.3')).toThrow()
  })

  it('formatTokenAmount mirrors weiToEthString', () => {
    expect(formatTokenAmount(10n ** 18n)).toBe('1')
  })
})
