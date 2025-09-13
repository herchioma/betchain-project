"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useLeaderboard, useSaleStatus } from "@/hooks/use-api"
import { Trophy, Medal, Award, Crown, Eye, EyeOff } from "lucide-react"

interface LeaderboardEntry {
  rank: number
  address: string
  bctPurchased: number
  ethSpent: number
  isCurrentUser?: boolean
  achievements: string[]
}

export function Leaderboard() {
  const { data: leaderboardRes, loading } = useLeaderboard()
  const { data: saleStatus } = useSaleStatus()
  const [showAddresses, setShowAddresses] = useState(false)
  const leaderboardData: LeaderboardEntry[] = (leaderboardRes?.leaderboard || []).map((entry: any, idx: number) => {
    const ethSpent = Number(entry.totalEth) / 1e18
    const bctPurchased = Number(entry.totalBct) / 1e18 // adapt if token decimals 18
    return {
      rank: idx + 1,
      address: entry.wallet,
      bctPurchased,
      ethSpent,
      achievements: [],
    }
  })

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-5 h-5 text-yellow-400" />
      case 2:
        return <Trophy className="w-5 h-5 text-gray-400" />
      case 3:
        return <Medal className="w-5 h-5 text-amber-600" />
      default:
        return <Award className="w-5 h-5 text-muted-foreground" />
    }
  }

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-400 to-yellow-600 text-black"
      case 2:
        return "bg-gradient-to-r from-gray-300 to-gray-500 text-black"
      case 3:
        return "bg-gradient-to-r from-amber-400 to-amber-600 text-black"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const formatAddress = (address: string) => {
    if (!showAddresses) return "Anonymous"
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  return (
    <Card className="bg-card border-border glow-effect">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg text-foreground flex items-center">
            <Trophy className="w-5 h-5 mr-2 text-primary" />
            Top Contributors
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAddresses(!showAddresses)}
            className="text-muted-foreground hover:text-foreground"
          >
            {showAddresses ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {showAddresses ? "Showing wallet addresses" : "Privacy mode enabled"} • {loading ? 'Loading...' : 'Auto-refresh'}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {leaderboardData.map((entry) => (
          <div
            key={entry.address}
            className={`flex items-center space-x-4 p-3 rounded-lg border transition-all ${
              entry.isCurrentUser
                ? "bg-primary/10 border-primary/30 glow-effect"
                : "bg-muted/20 border-border hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center space-x-3">
              <Badge
                className={`w-8 h-8 rounded-full flex items-center justify-center ${getRankBadgeColor(entry.rank)}`}
              >
                {entry.rank}
              </Badge>
              {getRankIcon(entry.rank)}
            </div>

            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-primary/20 text-primary text-xs">{entry.rank}</AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <p className="font-medium text-foreground">{formatAddress(entry.address)}</p>
                {entry.isCurrentUser && (
                  <Badge variant="secondary" className="text-xs pulse-neon">
                    You
                  </Badge>
                )}
              </div>
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                <span>{entry.bctPurchased.toLocaleString()} BCT</span>
                <span>{entry.ethSpent.toFixed(3)} ETH</span>
              </div>
            </div>

            <div className="flex space-x-1">
              {entry.achievements.map((achievement) => (
                <div
                  key={achievement}
                  className="w-6 h-6 rounded-full bg-secondary/20 flex items-center justify-center"
                  title={achievement}
                >
                  <span className="text-xs">🏆</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="text-center pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground">Leaderboard updates in real-time • Privacy toggle available</p>
        </div>
      </CardContent>
    </Card>
  )
}
