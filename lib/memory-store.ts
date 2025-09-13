// NOTE: Placeholder in-memory store. Replace with persistent DB (Postgres/Prisma) in production.
// Serverless cold starts will reset this state.
import { PurchaseRecord, LeaderboardEntry, Achievement } from '@/types/sale'

class MemoryStore {
  purchases: PurchaseRecord[] = []
  achievements: Achievement[] = [
    {
      id: '1',
      code: 'FIRST_BUY',
      title: 'First Purchase',
      description: 'Completed your first BCT token purchase',
      icon: '🎉',
      criteria: 'purchases >= 1'
    },
    {
      id: '2',
      code: 'WHALE',
      title: 'Whale',
      description: 'Accumulated > 5 ETH total contribution',
      icon: '🐋',
      criteria: 'totalEth > 5'
    }
  ]

  getLeaderboard(limit = 25): LeaderboardEntry[] {
    const map = new Map<string, LeaderboardEntry>()
    for (const p of this.purchases.filter(p => p.status !== 'failed')) {
      const prev = map.get(p.wallet) || { wallet: p.wallet, totalEth: '0', totalBct: '0', txCount: 0 }
      const eth = BigInt(prev.totalEth) + BigInt(this.toWei(p.ethAmount))
      const bct = BigInt(prev.totalBct) + BigInt(p.bctAmount)
      map.set(p.wallet, { wallet: p.wallet, totalEth: eth.toString(), totalBct: bct.toString(), txCount: prev.txCount + 1 })
    }
    return Array.from(map.values())
      .sort((a, b) => Number(b.totalEth) - Number(a.totalEth))
      .slice(0, limit)
  }

  addPurchase(p: PurchaseRecord) { this.purchases.push(p) }
  listPurchases(wallet?: string) { return wallet ? this.purchases.filter(p => p.wallet.toLowerCase() === wallet.toLowerCase()) : this.purchases }
  listAchievements() { return this.achievements }

  private toWei(eth: string) { return (BigInt(Math.floor(parseFloat(eth) * 1e9)) * BigInt(1e9)).toString() }
}

export const memoryStore = new MemoryStore()
