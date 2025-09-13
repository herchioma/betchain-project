import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { claimConfirmSchema } from '@/lib/validation'
import { normalizeAddress, rateLimit, verifyClaimTx } from '@/lib/security'

// Records a claim transaction hash. Actual claim token amount reconciliation happens via event sync.
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = claimConfirmSchema.parse(body)
    const walletNorm = normalizeAddress(parsed.wallet)

    if (!rateLimit(`claim:${walletNorm}`, { capacity: 5, refillPerSec: 0.5 })) {
      return NextResponse.json({ error: 'Rate limited' }, { status: 429 })
    }

    const existing = await prisma.claim.findFirst({ where: { txHash: parsed.txHash } })
    if (existing) {
      return NextResponse.json({ claim: {
        id: existing.id,
        wallet: existing.walletAddress,
        txHash: existing.txHash,
        amount: (Number(existing.amount)/1e18).toString(),
        createdAt: existing.createdAt.getTime(),
      }, note: 'duplicate_tx_hash_ignored' })
    }

    const verification = await verifyClaimTx(parsed.txHash, walletNorm)
    if (!verification.ok) {
      return NextResponse.json({ error: 'Tx verification failed', reason: verification.reason }, { status: 400 })
    }

    await prisma.wallet.upsert({ where: { address: walletNorm }, update: {}, create: { address: walletNorm } })
    // Amount left zero until reconciliation; event sync will populate real claimed amount.
    const claim = await prisma.claim.create({ data: {
      walletAddress: walletNorm,
      txHash: parsed.txHash,
      amount: BigInt(0)
    } })

    return NextResponse.json({ claim: {
      id: claim.id,
      wallet: claim.walletAddress,
      txHash: claim.txHash,
      amount: (Number(claim.amount)/1e18).toString(),
      createdAt: claim.createdAt.getTime(),
    } }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: 'Invalid claim confirmation', details: e.message }, { status: 400 })
  }
}
