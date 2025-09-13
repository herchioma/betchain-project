"use client"

import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from "react"

interface RealTimeData {
  totalTokens: number
  soldTokens: number
  remainingTokens: number
  ethRaised: number
  hardCap: number
  tokenPrice: number
  tokenPriceUSD: number
  saleEndTime: Date
  participantCount: number
  lastUpdate: Date
  isConnected: boolean
}

interface RealTimeContextType {
  data: RealTimeData
  subscribe: (callback: (data: RealTimeData) => void) => () => void
  forceUpdate: () => void
}

const RealTimeContext = createContext<RealTimeContextType | undefined>(undefined)

export function useRealTime() {
  const context = useContext(RealTimeContext)
  if (!context) {
    throw new Error("useRealTime must be used within a RealTimeProvider")
  }
  return context
}

interface RealTimeProviderProps {
  children: ReactNode
}

export function RealTimeProvider({ children }: RealTimeProviderProps) {
  const [data, setData] = useState<RealTimeData>({
    totalTokens: 20000000,
    soldTokens: 12500000,
    remainingTokens: 7500000,
    ethRaised: 175.5,
    hardCap: 280,
    tokenPrice: 12,
    tokenPriceUSD: 0.014,
    saleEndTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    participantCount: 1247,
    lastUpdate: new Date(),
    isConnected: true,
  })

  const subscribersRef = useRef<Array<(data: RealTimeData) => void>>([])

  useEffect(() => {
    subscribersRef.current.forEach((callback) => {
      try {
        callback(data)
      } catch (error) {
        console.error("[v0] Error in subscriber callback:", error)
      }
    })
  }, [data])

  // Simulate WebSocket connection and real-time updates
  useEffect(() => {
    const updateInterval = setInterval(() => {
      setData((prev) => {
        // Simulate realistic data changes
        const tokensSoldIncrease = Math.floor(Math.random() * 2000) + 100
        const newSoldTokens = Math.min(prev.soldTokens + tokensSoldIncrease, prev.totalTokens)
        const ethIncrease = (tokensSoldIncrease * prev.tokenPriceUSD) / 400 // Assuming $400 ETH
        const newEthRaised = prev.ethRaised + ethIncrease
        const participantIncrease = Math.floor(Math.random() * 5) + 1

        const newData: RealTimeData = {
          ...prev,
          soldTokens: newSoldTokens,
          remainingTokens: prev.totalTokens - newSoldTokens,
          ethRaised: newEthRaised,
          participantCount: prev.participantCount + participantIncrease,
          lastUpdate: new Date(),
        }

        return newData
      })
    }, 3000) // Update every 3 seconds

    // Simulate connection status changes
    const connectionInterval = setInterval(() => {
      setData((prev) => ({
        ...prev,
        isConnected: Math.random() > 0.05, // 95% uptime
      }))
    }, 30000) // Check connection every 30 seconds

    return () => {
      clearInterval(updateInterval)
      clearInterval(connectionInterval)
    }
  }, [])

  const subscribe = useCallback(
    (callback: (data: RealTimeData) => void) => {
      subscribersRef.current = [...subscribersRef.current, callback]

      setTimeout(() => {
        try {
          callback(data)
        } catch (error) {
          console.error("[v0] Error in initial subscriber callback:", error)
        }
      }, 0)

      // Return unsubscribe function
      return () => {
        subscribersRef.current = subscribersRef.current.filter((cb) => cb !== callback)
      }
    },
    [data],
  )

  const forceUpdate = useCallback(() => {
    setData((prev) => ({
      ...prev,
      lastUpdate: new Date(),
    }))
  }, [])

  const value: RealTimeContextType = {
    data,
    subscribe,
    forceUpdate,
  }

  return <RealTimeContext.Provider value={value}>{children}</RealTimeContext.Provider>
}
