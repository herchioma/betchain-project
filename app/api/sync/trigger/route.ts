import { NextResponse } from 'next/server'
import { syncEvents } from '@/lib/events-sync'

// Simple guard: optionally require header X-SYNC-KEY (future). For now open in dev.
export async function POST() {
  try {
    const result = await syncEvents()
    return NextResponse.json({ synced: true, result })
  } catch (e: any) {
    return NextResponse.json({ error: 'Sync failed', details: e.message }, { status: 500 })
  }
}
