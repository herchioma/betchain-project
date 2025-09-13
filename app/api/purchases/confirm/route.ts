import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { purchaseConfirmSchema } from '@/lib/validation'
import { parseEthToWei } from '@/lib/conversions'
import { normalizeAddress, rateLimit, verifyPurchaseTx } from '@/lib/security'

// Confirms a purchase after the user broadcasts an on-chain buy() transaction.
// This does not trust the client fully: it records intent and will later be reconciled by event indexing.
// Future enhancement: verify tx exists + belongs to wallet (ethers provider getTransaction) before accepting.

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = purchaseConfirmSchema.parse(body)

    // Rate limit per wallet (best-effort, in-memory)
    const walletNorm = normalizeAddress(parsed.wallet)
    if (!rateLimit(`purchase:${walletNorm}`, { capacity: 8, refillPerSec: 1 })) {
      return NextResponse.json({ error: 'Rate limited' }, { status: 429 })
    }

    const ethFloat = parseFloat(parsed.ethAmount)
    if (ethFloat <= 0) throw new Error('Amount must be > 0')

    const ethWei = parseEthToWei(parsed.ethAmount)

    // Upsert wallet & create purchase if not already recorded by txHash
    const existing = await prisma.purchase.findFirst({ where: { txHash: parsed.txHash } })
    if (existing) {
      return NextResponse.json({ purchase: {
        id: existing.id,
        wallet: existing.walletAddress,
        txHash: existing.txHash,
        ethAmount: (Number(existing.ethAmountWei)/1e18).toString(),
        bctAmount: (Number(existing.tokenAmount)/1e18).toString(),
        createdAt: existing.createdAt.getTime(),
        status: existing.status.toLowerCase(),
      }, note: 'duplicate_tx_hash_ignored' })
    }

    // Best-effort on-chain tx verification (non-blocking if mismatch? here we enforce)
    const verification = await verifyPurchaseTx(parsed.txHash, walletNorm)
    if (!verification.ok) {
      return NextResponse.json({ error: 'Tx verification failed', reason: verification.reason }, { status: 400 })
    }

    // Token amount cannot be trusted from client; set placeholder until event sync populates precise tokens.
    // We optimistically estimate token amount based on known price if previously persisted elsewhere.
    // For now set tokenAmount = 0 and allow sync script to update.
    const purchase = await prisma.$transaction(async (tx: import('@prisma/client').Prisma.TransactionClient) => {
      await tx.wallet.upsert({ where: { address: walletNorm }, update: {}, create: { address: walletNorm } })
      return tx.purchase.create({ data: {
        walletAddress: walletNorm,
        txHash: parsed.txHash,
        ethAmountWei: ethWei,
        tokenAmount: BigInt(0), // will be filled by event reconciliation
        status: 'PENDING'
      } })
    })

    return NextResponse.json({ purchase: {
      id: purchase.id,
      wallet: purchase.walletAddress,
      txHash: purchase.txHash,
      ethAmount: (Number(purchase.ethAmountWei)/1e18).toString(),
      bctAmount: (Number(purchase.tokenAmount)/1e18).toString(),
      createdAt: purchase.createdAt.getTime(),
      status: purchase.status.toLowerCase(),
    } }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: 'Invalid confirmation', details: e.message }, { status: 400 })
  }
}
