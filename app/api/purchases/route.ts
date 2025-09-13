import { NextResponse } from 'next/server'
import { purchaseInputSchema } from '@/lib/validation'
import { prisma, ensureSaleAggregate } from '@/lib/db'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const wallet = searchParams.get('wallet') || undefined
  const where = wallet ? { walletAddress: { equals: wallet, mode: 'insensitive' as any } } : {}
  const rows = await prisma.purchase.findMany({ where, orderBy: { createdAt: 'desc' }, take: 250 })
  type PurchaseRow = typeof rows[number]
  const purchases = rows.map((r: PurchaseRow) => ({
    id: r.id,
    txHash: r.txHash || null,
    wallet: r.walletAddress,
    ethAmount: (Number(r.ethAmountWei) / 1e18).toString(),
    bctAmount: (Number(r.tokenAmount) / 1e18).toString(),
    createdAt: r.createdAt.getTime(),
    status: r.status.toLowerCase()
  }))
  return NextResponse.json({ purchases })
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = purchaseInputSchema.parse(body)
    // Effects: create wallet & purchase (pending status)
    await ensureSaleAggregate()
    const ethFloat = parseFloat(parsed.ethAmount)
    if (ethFloat <= 0) throw new Error('Amount must be > 0')
    const ethWei = BigInt(Math.round(ethFloat * 1e6)) * BigInt(1e12) // convert with micro precision first
    // token amount = ethWei / priceWei * 10^18
    const agg = await prisma.saleAggregate.findFirstOrThrow()
    const tokens = (ethWei * BigInt(1e18)) / agg.tokenPriceWei
    const purchase = await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.wallet.upsert({ where: { address: parsed.wallet }, create: { address: parsed.wallet }, update: {} })
      return tx.purchase.create({ data: {
        walletAddress: parsed.wallet,
        ethAmountWei: ethWei,
        tokenAmount: tokens,
        status: 'PENDING'
      } })
    })
    return NextResponse.json({ purchase: {
      id: purchase.id,
      wallet: purchase.walletAddress,
      ethAmount: (Number(purchase.ethAmountWei)/1e18).toString(),
      bctAmount: (Number(purchase.tokenAmount)/1e18).toString(),
      createdAt: purchase.createdAt.getTime(),
      status: 'pending'
    } }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: 'Invalid request', details: e.message }, { status: 400 })
  }
}
