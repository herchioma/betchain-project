import { env } from './env'
import { ethers } from 'ethers'

// Minimal ABI fragments for required reads
const idoAbi = [
  'function tokenPriceWei() view returns (uint256)',
  'function tokensForSale() view returns (uint256)',
  'function tokensSold() view returns (uint256)',
  'function startTime() view returns (uint256)',
  'function endTime() view returns (uint256)',
  'function isPaused() view returns (bool)',
  'function allocatedTokens(address) view returns (uint256)',
  'function contributions(address) view returns (uint256)'
]

const erc20Abi = [
  'function decimals() view returns (uint8)'
]

let _provider: ethers.JsonRpcProvider | null = null
function provider(): ethers.JsonRpcProvider {
  if (!_provider) {
    _provider = new ethers.JsonRpcProvider(env.rpcUrl, env.chainId)
  }
  return _provider
}

export function getIdoContract() {
  return new ethers.Contract(env.idoAddress, idoAbi, provider())
}

export function getTokenContract() {
  return new ethers.Contract(env.tokenAddress, erc20Abi, provider())
}

export interface OnChainSaleState {
  tokenPriceWei: bigint
  tokensForSale: bigint
  tokensSold: bigint
  startTime: number
  endTime: number
  paused: boolean
  now: number
}

export async function fetchSaleState(): Promise<OnChainSaleState> {
  const ido = getIdoContract()
  const [price, forSale, sold, start, end, paused] = await Promise.all([
    ido.tokenPriceWei() as Promise<bigint>,
    ido.tokensForSale() as Promise<bigint>,
    ido.tokensSold() as Promise<bigint>,
    ido.startTime() as Promise<bigint>,
    ido.endTime() as Promise<bigint>,
    ido.isPaused() as Promise<boolean>,
  ])
  return {
    tokenPriceWei: price,
    tokensForSale: forSale,
    tokensSold: sold,
    startTime: Number(start),
    endTime: Number(end),
    paused,
    now: Math.floor(Date.now()/1000)
  }
}

export interface UserOnChainState {
  allocatedTokens: bigint
  contributionsWei: bigint
}

export async function fetchUserState(address: string): Promise<UserOnChainState> {
  const ido = getIdoContract()
  const [alloc, contrib] = await Promise.all([
    ido.allocatedTokens(address) as Promise<bigint>,
    ido.contributions(address) as Promise<bigint>
  ])
  return { allocatedTokens: alloc, contributionsWei: contrib }
}

export function estimateTokensForEth(ethWei: bigint, priceWei: bigint, tokenDecimals = 18): bigint {
  const scaling = 10n ** BigInt(tokenDecimals)
  return (ethWei * scaling) / priceWei
}
