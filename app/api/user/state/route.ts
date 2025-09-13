import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { fetchUserState } from '@/lib/contracts'

// Shape returned to frontend
interface UserStateResponse {
  wallet: string
  onChain: {
    allocatedTokens: string // raw 18d string
    contributionsEth: string // decimal string in ETH
  }
  offChain: {
    totalPurchasesEth: string
    totalPurchasesTokens: string
    pendingPurchases: number
    onchainPurchases: number
  }
  claims: {
    totalClaimedTokens: string
    claimCount: number
  }
  derived: {
    remainingAllocationTokens: string
  }
}

function weiToEthString(wei: bigint): string {
  const whole = wei / 10n**18n
  const frac = (wei % 10n**18n).toString().padStart(18,'0').replace(/0+$/,'')
  return frac.length ? `${whole}.${frac.slice(0,6)}` : whole.toString()
}

function formatTokenAmount(raw: bigint): string {
  // tokens assumed 18 decimals
  const whole = raw / 10n**18n
  const frac = (raw % 10n**18n).toString().padStart(18,'0').replace(/0+$/,'')
  return frac.length ? `${whole}.${frac.slice(0,4)}` : whole.toString()
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const wallet = (searchParams.get('wallet') || '').trim()
    if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
      return NextResponse.json({ error: 'Invalid wallet' }, { status: 400 })
    }

    // Parallel fetch on-chain + DB aggregates
    const [onChain, purchases, claims] = await Promise.all([
      fetchUserState(wallet),
      prisma.purchase.findMany({ where: { walletAddress: { equals: wallet, mode: 'insensitive' as any } } }),
      prisma.claim.findMany({ where: { walletAddress: { equals: wallet, mode: 'insensitive' as any } } })
    ])

  const totalEthWei = purchases.reduce((acc: bigint, p: typeof purchases[number]) => acc + p.ethAmountWei, 0n)
  const totalToken = purchases.reduce((acc: bigint, p: typeof purchases[number]) => acc + p.tokenAmount, 0n)
  const pendingPurchases = purchases.filter((p: typeof purchases[number]) => p.status === 'PENDING').length
  const onchainPurchases = purchases.filter((p: typeof purchases[number]) => p.status === 'ONCHAIN').length
  const totalClaimed = claims.reduce((acc: bigint, c: typeof claims[number]) => acc + c.amount, 0n)

  const remaining = onChain.allocatedTokens > totalClaimed ? (onChain.allocatedTokens - totalClaimed) : 0n

    const body: UserStateResponse = {
      wallet,
      onChain: {
        allocatedTokens: onChain.allocatedTokens.toString(),
        contributionsEth: weiToEthString(onChain.contributionsWei)
      },
      offChain: {
        totalPurchasesEth: weiToEthString(totalEthWei),
        totalPurchasesTokens: formatTokenAmount(totalToken),
        pendingPurchases,
        onchainPurchases
      },
      claims: {
        totalClaimedTokens: formatTokenAmount(totalClaimed),
        claimCount: claims.length
      },
      derived: {
  remainingAllocationTokens: formatTokenAmount(remaining as bigint)
      }
    }
    return NextResponse.json(body)
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to load user state', details: e.message }, { status: 500 })
  }
}
