import { NextResponse } from 'next/server'
import { prisma, seedAchievementsIfEmpty } from '@/lib/db'

export async function GET() {
  await seedAchievementsIfEmpty()
  const list = await prisma.achievement.findMany({ orderBy: { createdAt: 'asc' } })
  return NextResponse.json({ achievements: list })
}
