// Global test setup: set minimal env required by lib/env.ts and others
process.env.CHAIN_ID = process.env.CHAIN_ID || '11155111'
process.env.RPC_URL = process.env.RPC_URL || 'http://127.0.0.1:8545'
process.env.IDO_CONTRACT_ADDRESS = process.env.IDO_CONTRACT_ADDRESS || '0x1111111111111111111111111111111111111111'
process.env.TOKEN_CONTRACT_ADDRESS = process.env.TOKEN_CONTRACT_ADDRESS || '0x2222222222222222222222222222222222222222'
process.env.IDO_TOKEN_ADDRESS = process.env.IDO_TOKEN_ADDRESS || process.env.TOKEN_CONTRACT_ADDRESS
process.env.IDO_TOKEN_PRICE_WEI = process.env.IDO_TOKEN_PRICE_WEI || '35000000000000'
process.env.IDO_NETWORK = process.env.IDO_NETWORK || 'sepolia'
process.env.IDO_CHAIN_ID = process.env.IDO_CHAIN_ID || process.env.CHAIN_ID
process.env.NEXT_PUBLIC_BLOCK_EXPLORER_BASE = process.env.NEXT_PUBLIC_BLOCK_EXPLORER_BASE || 'https://sepolia.etherscan.io'
process.env.APP_VERSION = process.env.APP_VERSION || 'test'

// Ensure fetch/Request/Response exist (Node >=18)
if (typeof fetch === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const undici = require('undici')
  // @ts-ignore
  globalThis.fetch = undici.fetch
  // @ts-ignore
  globalThis.Headers = undici.Headers
  // @ts-ignore
  globalThis.Request = undici.Request
  // @ts-ignore
  globalThis.Response = undici.Response
}
