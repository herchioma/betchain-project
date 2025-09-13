"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
// Replaced real-time mock with backend polling hook
import { useSaleStatus } from "@/hooks/use-api"
import { Clock, TrendingUp, Target, Coins, Users } from "lucide-react"

interface AdaptedSaleData {
  totalTokens: number
  soldTokens: number
  remainingTokens: number
  ethRaised: number
  hardCap: number
  tokenPrice: number
  tokenPriceUSD: number
  saleEndTime: Date
  participantCount: number
}

export function SaleOverviewPanel() {
  const { data: apiData, loading } = useSaleStatus()
  // Adapt API structure to former component expectations
  const saleData: AdaptedSaleData = {
    totalTokens: apiData?.totalTokens || 0,
    soldTokens: apiData?.tokensSold || 0,
    remainingTokens: apiData?.remainingTokens || 0,
    ethRaised: apiData?.ethRaised || 0,
    hardCap: apiData?.hardCapEth || 0,
    tokenPrice: Math.round((apiData?.tokenPriceEth || 0) * 10 ** 6) / 10 ** 6,
    tokenPriceUSD: 0.014, // static placeholder, could be computed via oracle
    saleEndTime: new Date((apiData?.endTime || (Date.now()/1000)) * 1000),
    participantCount: apiData?.participantCount || 0,
  }
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  })

  // Countdown timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime()
      const distance = saleData.saleEndTime.getTime() - now

      if (distance > 0) {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000),
        })
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 })
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [saleData.saleEndTime])

  const progressPercentage = saleData.totalTokens ? (saleData.soldTokens / saleData.totalTokens) * 100 : 0
  const hardCapPercentage = saleData.hardCap ? (saleData.ethRaised / saleData.hardCap) * 100 : 0

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-foreground">IDO Overview {loading && <span className='text-xs text-muted-foreground'>(Loading...)</span>}</h2>
        <span className="text-xs text-muted-foreground">Auto-refreshing</span>
      </div>

      {/* Main Sale Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Coins className="w-4 h-4 mr-2" />
              Total Supply
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{formatNumber(saleData.totalTokens)}</p>
            <p className="text-sm text-primary">BCT Tokens</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Target className="w-4 h-4 mr-2" />
              Remaining
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-secondary pulse-neon">{formatNumber(saleData.remainingTokens)}</p>
            <p className="text-sm text-muted-foreground">BCT Available</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Token Price</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">₦{saleData.tokenPrice}</p>
            <p className="text-sm text-secondary">${saleData.tokenPriceUSD}</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <TrendingUp className="w-4 h-4 mr-2" />
              ETH Raised
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{saleData.ethRaised.toFixed(2)}</p>
            <p className="text-sm text-muted-foreground">of {saleData.hardCap} ETH</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Participants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-secondary">{formatNumber(saleData.participantCount)}</p>
            <p className="text-sm text-muted-foreground">Contributors</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sale Progress */}
        <Card className="bg-card border-border glow-effect">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">Sale Progress</CardTitle>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Tokens Sold</span>
              <Badge variant="secondary" className="pulse-neon">
                {progressPercentage.toFixed(1)}% Complete
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progressPercentage} className="h-3" />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{formatNumber(saleData.soldTokens)} BCT</span>
              <span className="text-foreground">{formatNumber(saleData.totalTokens)} BCT</span>
            </div>
          </CardContent>
        </Card>

        {/* Hard Cap Progress */}
        <Card className="bg-card border-border glow-effect">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">Funding Progress</CardTitle>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Hard Cap</span>
              <Badge variant="secondary" className="pulse-neon">
                {hardCapPercentage.toFixed(1)}% Raised
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={hardCapPercentage} className="h-3" />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{saleData.ethRaised.toFixed(2)} ETH</span>
              <span className="text-foreground">{saleData.hardCap} ETH</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Countdown Timer */}
      <Card className="bg-card border-border glow-effect">
        <CardHeader>
          <CardTitle className="text-lg text-foreground flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Sale Ends In
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
              <p className="text-2xl font-bold text-primary">{timeLeft.days}</p>
              <p className="text-sm text-muted-foreground">Days</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
              <p className="text-2xl font-bold text-primary">{timeLeft.hours}</p>
              <p className="text-sm text-muted-foreground">Hours</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
              <p className="text-2xl font-bold text-primary">{timeLeft.minutes}</p>
              <p className="text-sm text-muted-foreground">Minutes</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
              <p className="text-2xl font-bold text-primary pulse-neon">{timeLeft.seconds}</p>
              <p className="text-sm text-muted-foreground">Seconds</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trust & Transparency Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-secondary text-xl">🛡️</span>
            </div>
            <h3 className="font-semibold text-foreground mb-1">Security Audited</h3>
            <p className="text-xs text-muted-foreground">Verified by CertiK</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-primary text-xl">⛓️</span>
            </div>
            <h3 className="font-semibold text-foreground mb-1">On-Chain Verified</h3>
            <p className="text-xs text-muted-foreground">Transparent & Immutable</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <div className="w-12 h-12 bg-destructive/20 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-destructive text-xl">🚀</span>
            </div>
            <h3 className="font-semibold text-foreground mb-1">Community Driven</h3>
            <p className="text-xs text-muted-foreground">Built for Gamers</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
