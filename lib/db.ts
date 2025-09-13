import { PrismaClient } from '@prisma/client'

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined
}

export const prisma = global.prisma || new PrismaClient({ log: ['error', 'warn'] })
if (process.env.NODE_ENV !== 'production') global.prisma = prisma

// Helper to ensure a single SaleAggregate row exists
export async function ensureSaleAggregate() {
  const existing = await prisma.saleAggregate.findFirst()
  if (existing) return existing
  // default values (match earlier mock)
  return prisma.saleAggregate.create({ data: {
    tokensForSale: BigInt(20_000_000) * BigInt(1e18),
    hardCapEthWei: BigInt(280) * BigInt(1e18),
    tokenPriceWei: BigInt(35_000_000_000_000), // 0.000035 ETH
    startTime: Math.floor(Date.now()/1000) - 3600,
    endTime: Math.floor(Date.now()/1000) + 7*24*3600,
    paused: false,
  }})
}

export async function seedAchievementsIfEmpty() {
  const count = await prisma.achievement.count()
  if (count > 0) return
  await prisma.achievement.createMany({ data: [
    { code: 'FIRST_BUY', title: 'First Purchase', description: 'Completed your first BCT token purchase', icon: '🎉', rarity: 'common' },
    { code: 'WHALE', title: 'Whale', description: 'Contributed > 5 ETH total', icon: '🐋', rarity: 'epic' },
    { code: 'SPEED', title: 'Speed Demon', description: 'Fast confirmed purchase', icon: '⚡', rarity: 'rare' },
  ]})
}
