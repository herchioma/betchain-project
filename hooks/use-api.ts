"use client"

import { useEffect, useState, useCallback, useRef } from 'react'

interface ApiState<T> {
  data: T | null
  loading: boolean
  error: string | null
  refreshedAt?: number
}

function usePollingFetch<T>(url: string, intervalMs = 5000, immediate = true) : ApiState<T> & { refresh: () => void } {
  const [state, setState] = useState<ApiState<T>>({ data: null, loading: !!immediate, error: null })
  const abortRef = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setState(prev => ({ ...prev, loading: true, error: null }))
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-cache' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setState({ data: json, loading: false, error: null, refreshedAt: Date.now() })
    } catch (e: any) {
      if (e.name === 'AbortError') return
      setState(prev => ({ ...prev, loading: false, error: e.message }))
    }
  }, [url])

  useEffect(() => {
    if (immediate) load()
    const id = setInterval(load, intervalMs)
    return () => { clearInterval(id); abortRef.current?.abort() }
  }, [load, intervalMs, immediate])

  return { ...state, refresh: load }
}

// Specific hooks
export function useSaleStatus() {
  return usePollingFetch<import('@/types/sale').SaleStatus>('/api/sale/status', 4000, true)
}

export function useLeaderboard() {
  return usePollingFetch<{ leaderboard: any[] }>('/api/leaderboard', 8000, true)
}

export function useAchievements() {
  return usePollingFetch<{ achievements: any[] }>('/api/achievements', 15000, true)
}

export function usePurchases(wallet?: string) {
  const qp = wallet ? `?wallet=${wallet}` : ''
  return usePollingFetch<{ purchases: any[] }>(`/api/purchases${qp}`, 7000, !!wallet)
}

export function useUserState(wallet?: string) {
  const qp = wallet ? `?wallet=${wallet}` : ''
  return usePollingFetch<{ user: any }>(`/api/user/state${qp}`, 6000, !!wallet)
}
