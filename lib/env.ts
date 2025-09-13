import { z } from 'zod'

// Centralized environment variable resolution with compatibility for IDO_* naming.
// Prefer explicit envs if present; gracefully fall back to provided alternatives.

function pick(...candidates: Array<string | undefined>): string | undefined {
  return candidates.find(v => v !== undefined && v !== '')
}

// Resolve chainId from CHAIN_ID or IDO_CHAIN_ID
const rawChainId = pick(process.env.CHAIN_ID, process.env.IDO_CHAIN_ID)
const chainIdSchema = z.string().regex(/^\d+$/)
if (!rawChainId || !chainIdSchema.safeParse(rawChainId).success) {
  throw new Error('CHAIN_ID or IDO_CHAIN_ID is required and must be a number')
}
const chainId = Number(rawChainId)

// Resolve RPC URL from RPC_URL or INDEXER_RPC_URL; fallback for Sepolia if missing
let rpcUrl = pick(process.env.RPC_URL, process.env.INDEXER_RPC_URL)
if (!rpcUrl) {
  if (chainId === 11155111) rpcUrl = 'https://rpc.sepolia.org'
}
const rpcUrlSchema = z.string().url()
if (!rpcUrl || !rpcUrlSchema.safeParse(rpcUrl).success) {
  throw new Error('RPC_URL or INDEXER_RPC_URL is required (valid URL)')
}

// Resolve contract addresses (IDO + TOKEN)
const rawIdo = pick(process.env.IDO_CONTRACT_ADDRESS)
const rawToken = pick(process.env.TOKEN_CONTRACT_ADDRESS, process.env.IDO_TOKEN_ADDRESS)
const addrSchema = z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid address')
if (!rawIdo || !addrSchema.safeParse(rawIdo).success) {
  throw new Error('IDO_CONTRACT_ADDRESS is required and must be a valid address')
}
if (!rawToken || !addrSchema.safeParse(rawToken).success) {
  throw new Error('TOKEN_CONTRACT_ADDRESS or IDO_TOKEN_ADDRESS is required and must be a valid address')
}

const adminAddress = process.env.ADMIN_ADDRESS
const adminSyncKey = process.env.ADMIN_SYNC_KEY
if (adminAddress && !addrSchema.safeParse(adminAddress).success) {
  throw new Error('ADMIN_ADDRESS is invalid')
}
if (adminSyncKey && adminSyncKey.length < 16) {
  throw new Error('ADMIN_SYNC_KEY too short')
}

export const env = {
  chainId,
  rpcUrl,
  idoAddress: rawIdo,
  tokenAddress: rawToken,
  adminAddress,
  adminSyncKey,
}
