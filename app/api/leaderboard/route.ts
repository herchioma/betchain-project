import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const rows = await prisma.purchase.groupBy({
    by: ['walletAddress'],
    where: { status: { equals: 'ONCHAIN' } },
    _sum: { ethAmountWei: true, tokenAmount: true },
    _count: { _all: true }
  })
  const sorted = rows.map((r: typeof rows[number]) => ({
    wallet: r.walletAddress,
    totalEth: (Number(r._sum.ethAmountWei || 0n)/1e18).toString(),
    totalBct: (Number(r._sum.tokenAmount || 0n)/1e18).toString(),
    txCount: r._count._all
  })).sort((a: any, b: any) => Number(b.totalEth) - Number(a.totalEth)).slice(0,25)
  const leaderboard = sorted.map((entry: any, idx: number) => ({ rank: idx+1, ...entry }))
  return NextResponse.json({ leaderboard, updatedAt: Date.now() })
}
