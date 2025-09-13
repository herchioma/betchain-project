import { describe, it, expect } from 'vitest'
import { purchaseInputSchema, purchaseConfirmSchema, claimConfirmSchema } from '@/lib/validation'

describe('validation', () => {
  const addr = '0x0000000000000000000000000000000000000000'
  const tx = '0x' + 'a'.repeat(64)

  it('purchaseInputSchema validates', () => {
    expect(() => purchaseInputSchema.parse({ wallet: addr, ethAmount: '0.1' })).not.toThrow()
    expect(() => purchaseInputSchema.parse({ wallet: 'bad', ethAmount: '0.1' })).toThrow()
    expect(() => purchaseInputSchema.parse({ wallet: addr, ethAmount: 'bad' })).toThrow()
  })

  it('purchaseConfirmSchema validates', () => {
    expect(() => purchaseConfirmSchema.parse({ wallet: addr, txHash: tx, ethAmount: '1' })).not.toThrow()
    expect(() => purchaseConfirmSchema.parse({ wallet: addr, txHash: '0x123', ethAmount: '1' })).toThrow()
  })

  it('claimConfirmSchema validates', () => {
    expect(() => claimConfirmSchema.parse({ wallet: addr, txHash: tx, amount: '0.5' })).not.toThrow()
    expect(() => claimConfirmSchema.parse({ wallet: addr, txHash: tx, amount: 'notnum' })).toThrow()
  })
})
