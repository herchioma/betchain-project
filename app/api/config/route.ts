import { NextResponse } from 'next/server'

// Helper to parse bigint-compatible decimal (wei) from env or default
function parseWei(value: string | undefined, fallback: bigint): bigint {
  if (!value) return fallback
  try {
    if (value.startsWith('0x')) return BigInt(value)
    return BigInt(value)
  } catch {
    return fallback
  }
}

export async function GET() {
  // Server environment (non-public). Only expose the safe subset to clients.
  const network = process.env.IDO_NETWORK || 'sepolia'
  const chainId = Number(process.env.IDO_CHAIN_ID || 11155111)
  // Do NOT return placeholder addresses; return null if missing so clients can guard.
  const tokenAddress = process.env.IDO_TOKEN_ADDRESS || null
  const idoAddress = process.env.IDO_CONTRACT_ADDRESS || null
  const blockExplorerUrl = process.env.NEXT_PUBLIC_BLOCK_EXPLORER_BASE || 'https://sepolia.etherscan.io'
  const version = process.env.APP_VERSION || '0.1.0'
  const tokenPriceWei = parseWei(process.env.IDO_TOKEN_PRICE_WEI, 35000000000000n) // 0.000035 ETH default
  const tokenPriceEth = Number(tokenPriceWei) / 1e18

  const missing: string[] = []
  if (!process.env.IDO_TOKEN_ADDRESS) missing.push('IDO_TOKEN_ADDRESS')
  if (!process.env.IDO_CONTRACT_ADDRESS) missing.push('IDO_CONTRACT_ADDRESS')

  return NextResponse.json({
    network,
    chainId,
    tokenAddress,
    idoAddress,
    tokenPriceEth,
    version,
    blockExplorerUrl,
    missing: missing.length ? missing : undefined
  })
}
