import { ethers } from 'ethers'
import { env } from './env'

// Normalize an Ethereum address to checksum form, throws if invalid
export function normalizeAddress(addr: string): string {
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) throw new Error('Invalid address format')
  return ethers.getAddress(addr)
}

// Very lightweight in-memory rate limiter (per key) – survives only in-memory (stateless in serverless may reset each invoke)
const rlState: Record<string, { tokens: number; updated: number }> = {}
interface RateLimitOpts { capacity?: number; refillPerSec?: number }
export function rateLimit(key: string, opts: RateLimitOpts = {}): boolean {
  const capacity = opts.capacity ?? 10
  const refillPerSec = opts.refillPerSec ?? 2
  const now = Date.now()
  const bucket = rlState[key] || { tokens: capacity, updated: now }
  const deltaSec = (now - bucket.updated)/1000
  const refill = deltaSec * refillPerSec
  bucket.tokens = Math.min(capacity, bucket.tokens + refill)
  bucket.updated = now
  if (bucket.tokens < 1) {
    rlState[key] = bucket
    return false
  }
  bucket.tokens -= 1
  rlState[key] = bucket
  return true
}

// Verify a transaction hash belongs to the expected wallet & target contract (best-effort) – optional strict mode ensures value matches
export async function verifyPurchaseTx(txHash: string, wallet: string, strictEthWei?: bigint): Promise<{ ok: boolean; reason?: string }> {
  try {
    const provider = new ethers.JsonRpcProvider(env.rpcUrl, env.chainId)
    const tx = await provider.getTransaction(txHash)
    if (!tx) return { ok: false, reason: 'tx_not_found' }
    if (tx.from.toLowerCase() !== wallet.toLowerCase()) return { ok: false, reason: 'from_mismatch' }
    if (!tx.to || tx.to.toLowerCase() !== env.idoAddress.toLowerCase()) return { ok: false, reason: 'to_mismatch' }
    if (strictEthWei !== undefined && tx.value !== strictEthWei) return { ok: false, reason: 'value_mismatch' }
    return { ok: true }
  } catch (e) {
    return { ok: false, reason: 'verification_error' }
  }
}

export async function verifyClaimTx(txHash: string, wallet: string): Promise<{ ok: boolean; reason?: string }> {
  try {
    const provider = new ethers.JsonRpcProvider(env.rpcUrl, env.chainId)
    const tx = await provider.getTransaction(txHash)
    if (!tx) return { ok: false, reason: 'tx_not_found' }
    if (tx.from.toLowerCase() !== wallet.toLowerCase()) return { ok: false, reason: 'from_mismatch' }
    if (!tx.to || tx.to.toLowerCase() !== env.idoAddress.toLowerCase()) return { ok: false, reason: 'to_mismatch' }
    return { ok: true }
  } catch {
    return { ok: false, reason: 'verification_error' }
  }
}
