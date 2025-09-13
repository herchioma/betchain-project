import { NextResponse } from 'next/server'
import { fetchSaleState } from '@/lib/contracts'
import { prisma } from '@/lib/db'
import { env } from '@/lib/env'

export async function GET() {
  try {
    const chain = await fetchSaleState()
    const agg = await prisma.saleAggregate.findFirst().catch(()=>null)
    const purchases = await prisma.purchase.count({ where: { status: { in: ['PENDING','ONCHAIN'] } } })
    const distinctWallets = await prisma.purchase.findMany({ distinct: ['walletAddress'], select: { walletAddress: true } })
    const onchainEthRaised = Number(((chain.tokensSold * chain.tokenPriceWei)/10n**18n))/1e18
    const hardCapEth = Number((chain.tokensForSale * chain.tokenPriceWei)/10n**18n)/1e18
    return NextResponse.json({
      chain: {
        tokensForSale: chain.tokensForSale.toString(),
        tokensSold: chain.tokensSold.toString(),
        tokenPriceWei: chain.tokenPriceWei.toString(),
        startTime: chain.startTime,
        endTime: chain.endTime,
        paused: chain.paused,
        now: chain.now,
      },
      derived: {
        onchainEthRaised,
        hardCapEth,
        remainingTokens: (chain.tokensForSale - chain.tokensSold).toString(),
      },
      db: {
        aggregate: agg ? {
          tokenPriceWei: agg.tokenPriceWei.toString(),
          hardCapEthWei: agg.hardCapEthWei.toString(),
          tokensForSale: agg.tokensForSale.toString(),
        } : null,
        purchases,
        participantCount: distinctWallets.length,
      },
      config: {
        adminAddress: env.adminAddress || null,
        chainId: env.chainId,
        idoAddress: env.idoAddress,
        tokenAddress: env.tokenAddress,
      }
    })
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to load admin sale view', details: e.message }, { status: 500 })
  }
}
