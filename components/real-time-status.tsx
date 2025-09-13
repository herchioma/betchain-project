"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useRealTime } from "@/components/real-time-context"
import { Wifi, WifiOff, RefreshCw, Clock } from "lucide-react"

export function RealTimeStatus() {
  const { data, forceUpdate } = useRealTime()
  const [lastUpdateText, setLastUpdateText] = useState("")

  useEffect(() => {
    const updateLastUpdateText = () => {
      const now = new Date()
      const diff = Math.floor((now.getTime() - data.lastUpdate.getTime()) / 1000)

      if (diff < 60) {
        setLastUpdateText(`${diff}s ago`)
      } else if (diff < 3600) {
        setLastUpdateText(`${Math.floor(diff / 60)}m ago`)
      } else {
        setLastUpdateText(`${Math.floor(diff / 3600)}h ago`)
      }
    }

    updateLastUpdateText()
    const interval = setInterval(updateLastUpdateText, 1000)
    return () => clearInterval(interval)
  }, [data.lastUpdate])

  return (
    <div className="flex items-center space-x-3 text-sm">
      <div className="flex items-center space-x-2">
        {data.isConnected ? (
          <>
            <Wifi className="w-4 h-4 text-secondary" />
            <Badge variant="secondary" className="text-xs pulse-neon">
              Live
            </Badge>
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4 text-destructive" />
            <Badge variant="destructive" className="text-xs">
              Disconnected
            </Badge>
          </>
        )}
      </div>

      <div className="flex items-center space-x-1 text-muted-foreground">
        <Clock className="w-3 h-3" />
        <span className="text-xs">Updated {lastUpdateText}</span>
      </div>

      <Button variant="ghost" size="sm" onClick={forceUpdate} className="h-6 px-2 text-xs">
        <RefreshCw className="w-3 h-3" />
      </Button>
    </div>
  )
}
