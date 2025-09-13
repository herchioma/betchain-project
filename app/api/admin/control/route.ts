import { NextResponse } from 'next/server'
import { env } from '@/lib/env'
import { ethers } from 'ethers'

// Minimal ABI with required admin setters. Adjust if actual contract differs.
const adminAbi = [
  'function setPause(bool _p) external',
  'function setTokenPrice(uint256) external',
  'function setSaleWindow(uint256,uint256) external'
]

interface ControlBody {
  action: 'pause' | 'unpause' | 'setPrice' | 'setWindow'
  priceWei?: string
  startTime?: number
  endTime?: number
}

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export async function POST(req: Request) {
  try {
    // Lightweight guard: require ADMIN_SYNC_KEY header if defined
    if (env.adminSyncKey) {
      const headerKey = req.headers.get('x-sync-key')
      if (headerKey !== env.adminSyncKey) return unauthorized()
    }
    const body = await req.json() as ControlBody
    if (!body.action) return NextResponse.json({ error: 'Missing action' }, { status: 400 })

    if (!('ethereum' in globalThis)) {
      return NextResponse.json({ error: 'No signer available in server runtime. Provide server-side wallet integration for real admin ops.' }, { status: 501 })
    }
    // NOTE: In a secure production setup, server would hold a signer (e.g., via private key / KMS). Not implemented here.
    return NextResponse.json({ error: 'Admin control not fully implemented server-side (no signer). Use client-side privileged wallet for now.' }, { status: 501 })
  } catch (e: any) {
    return NextResponse.json({ error: 'Control operation failed', details: e.message }, { status: 400 })
  }
}
