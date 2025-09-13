// Central shared types for sale / purchases / leaderboard
export interface SaleStatus {
  totalTokens: number
  tokensForSale: number
  tokensSold: number
  remainingTokens: number
  ethRaised: number
  hardCapEth: number
  tokenPriceWei: string
  tokenPriceEth: number
  startTime: number
  endTime: number
  now: number
  paused: boolean
  participantCount: number
}

export interface PurchaseRecord {
  id: string
  txHash?: string
  wallet: string
  ethAmount: string // store as string to avoid precision drift
  bctAmount: string
  createdAt: number
  status: 'pending' | 'onchain' | 'failed'
  reason?: string
}

export interface LeaderboardEntry {
  wallet: string
  totalEth: string
  totalBct: string
  txCount: number
}

export interface Achievement {
  id: string
  code: string
  title: string
  description: string
  icon: string
  criteria: string
}

export interface ApiError {
  error: string
  details?: any
}
