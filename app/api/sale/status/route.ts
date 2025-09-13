import { NextResponse } from 'next/server'
import type { SaleStatus } from '@/types/sale'
import { prisma } from '@/lib/db'
import { fetchSaleState } from '@/lib/contracts'
import { weiToEthString } from '@/lib/conversions'

export async function GET() {
  try {
    // On-chain canonical sale state
    const chain = await fetchSaleState()

    // Participant count approximation (distinct purchasers with pending/onchain purchases)
    const wallets = await prisma.purchase.findMany({
      where: { status: { in: ['PENDING','ONCHAIN'] } },
      select: { walletAddress: true },
      distinct: ['walletAddress']
    })
    const participantCount = wallets.length

    const remaining = chain.tokensForSale - chain.tokensSold

    // Derive ETH raised = (tokensSold * priceWei) / 1e18 (since price is in wei per 1 token (10^18 units))
    const ethRaisedWei = (chain.tokensSold * chain.tokenPriceWei) / 10n**18n
    const ethRaised = Number(ethRaisedWei) / 1e18

    // Fallback: aggregate DB purchases (may include pending). Use ONCHAIN only for reliability.
    const dbAgg = await prisma.purchase.aggregate({
      _sum: { ethAmountWei: true },
      where: { status: { in: ['ONCHAIN'] } }
    })
    const dbEthRaised = dbAgg._sum.ethAmountWei ? Number(dbAgg._sum.ethAmountWei) / 1e18 : 0

    // Hard cap in ETH = (tokensForSale * priceWei)/1e18
    const hardCapEth = Number((chain.tokensForSale * chain.tokenPriceWei) / 10n**18n) / 1e18
    const status: SaleStatus = {
      totalTokens: Number(chain.tokensForSale / 10n**18n),
      tokensForSale: Number(chain.tokensForSale / 10n**18n),
      tokensSold: Number(chain.tokensSold / 10n**18n),
      remainingTokens: Number(remaining / 10n**18n),
  ethRaised: ethRaised || dbEthRaised,
  hardCapEth,
      tokenPriceWei: chain.tokenPriceWei.toString(),
      tokenPriceEth: Number(chain.tokenPriceWei) / 1e18,
      startTime: chain.startTime,
      endTime: chain.endTime,
      now: chain.now,
      paused: chain.paused,
      participantCount,
    }
    return NextResponse.json(status)
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to load sale status', details: e.message }, { status: 500 })
  }
}
