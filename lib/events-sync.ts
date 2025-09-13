import { prisma } from './db'
import { env } from './env'
import { ethers } from 'ethers'
import { getIdoContract } from './contracts'

// ABI fragments for events (adjust if actual signature differs)
const purchasedEvent = 'event Purchased(address indexed buyer, uint256 ethAmount, uint256 tokenAmount)'
const claimedEvent = 'event Claimed(address indexed buyer, uint256 amount)'

export interface SyncResult {
  fromBlock: bigint
  toBlock: bigint
  purchases: number
  claims: number
}

async function getCursor(tx = prisma) {
  return tx.syncCursor.upsert({
    where: { id: 1 },
    create: { id: 1, lastBlock: BigInt(0) },
    update: {}
  })
}

export async function syncEvents(maxRange = 3500): Promise<SyncResult> {
  const provider = new ethers.JsonRpcProvider(env.rpcUrl, env.chainId)
  const latest = await provider.getBlockNumber()
  return prisma.$transaction(async (tx: typeof prisma) => {
    const cursor = await getCursor(tx)
    const fromBlock = Number(cursor.lastBlock) === 0 ? latest - 5000 : Number(cursor.lastBlock) + 1
    const boundedFrom = Math.max(0, fromBlock)
    if (boundedFrom > latest) {
      return { fromBlock: BigInt(boundedFrom), toBlock: BigInt(latest), purchases: 0, claims: 0 }
    }
    const toBlock = Math.min(latest, boundedFrom + maxRange)
    const ido = getIdoContract()

    const purchaseLogs = await provider.getLogs({
      fromBlock: boundedFrom,
      toBlock,
      address: env.idoAddress,
      topics: [ethers.id(purchasedEvent)]
    })
    const claimLogs = await provider.getLogs({
      fromBlock: boundedFrom,
      toBlock,
      address: env.idoAddress,
      topics: [ethers.id(claimedEvent)]
    })

    const iface = new ethers.Interface([purchasedEvent, claimedEvent])

    let purchaseCount = 0
    for (const log of purchaseLogs) {
      try {
        const parsed = iface.decodeEventLog('Purchased', log.data, log.topics)
        const buyer: string = parsed[0]
        const ethAmount: bigint = parsed[1]
        const tokenAmount: bigint = parsed[2]
        // Upsert purchase by txHash (unique) or buyer+value fallback
        // If a prior placeholder row exists (pending), update it.
        const existing = await tx.purchase.findFirst({ where: { txHash: log.transactionHash } })
        if (existing) {
          if (existing.status !== 'ONCHAIN' || existing.tokenAmount === BigInt(0)) {
            await tx.purchase.update({ where: { id: existing.id }, data: {
              tokenAmount,
              ethAmountWei: ethAmount,
              status: 'ONCHAIN',
              confirmedAt: new Date()
            } })
          }
        } else {
          await tx.wallet.upsert({ where: { address: buyer }, update: {}, create: { address: buyer } })
          await tx.purchase.create({ data: {
            walletAddress: buyer,
            txHash: log.transactionHash,
            ethAmountWei: ethAmount,
            tokenAmount,
            status: 'ONCHAIN',
            confirmedAt: new Date()
          } })
        }
        purchaseCount++
      } catch (e) {
        // Ignore malformed log (signature mismatch)
      }
    }

    let claimCount = 0
    for (const log of claimLogs) {
      try {
        const parsed = iface.decodeEventLog('Claimed', log.data, log.topics)
        const buyer: string = parsed[0]
        const amount: bigint = parsed[1]
        // Record claim row if not exists for tx
        const existing = await tx.claim.findFirst({ where: { txHash: log.transactionHash } })
        if (!existing) {
          await tx.wallet.upsert({ where: { address: buyer }, update: {}, create: { address: buyer } })
          await tx.claim.create({ data: {
            walletAddress: buyer,
            txHash: log.transactionHash,
            amount
          } })
        }
        claimCount++
      } catch (e) {
        // ignore
      }
    }

    await tx.syncCursor.update({ where: { id: 1 }, data: { lastBlock: BigInt(toBlock) } })

    return { fromBlock: BigInt(boundedFrom), toBlock: BigInt(toBlock), purchases: purchaseCount, claims: claimCount }
  })
}
