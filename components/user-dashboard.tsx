"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useWeb3 } from "@/components/web3-provider"
import { useToast } from "@/hooks/use-toast"
import { usePurchases, useUserState } from "@/hooks/use-api"
import { Download, ExternalLink, TrendingUp, Clock, CheckCircle, XCircle, Coins, Calendar } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface TransactionUI {
  id: string
  hash: string
  timestamp: Date
  ethAmount: number
  bctAmount: number
  status: "pending" | "success" | "failed"
  gasUsed?: number
  gasFee?: number
}

interface UserStats {
  totalBCTPurchased: number
  totalETHSpent: number
  totalTransactions: number
  averagePurchaseSize: number
  firstPurchaseDate: Date | null
  estimatedValue: number
}

export function UserDashboard() {
  const { wallet } = useWeb3()
  const { toast } = useToast()

  const [transactions, setTransactions] = useState<TransactionUI[]>([])
  const [userStats, setUserStats] = useState<UserStats>({
    totalBCTPurchased: 0,
    totalETHSpent: 0,
    totalTransactions: 0,
    averagePurchaseSize: 0,
    firstPurchaseDate: null,
    estimatedValue: 0,
  })

  // Mock transaction data - in real app, this would come from blockchain/API
  const { data: purchasesRes, loading } = usePurchases(wallet?.address)
  const { data: userStateRes } = useUserState(wallet?.address)

  useEffect(() => {
    if (!wallet || !purchasesRes) return
    const mapped: TransactionUI[] = purchasesRes.purchases.map((p: any, idx: number) => ({
      id: p.id,
      hash: p.txHash || p.id.padEnd(66,'0').replace(/-/g,'').slice(0,66).padEnd(66,'0'),
      timestamp: new Date(p.createdAt),
      ethAmount: parseFloat(p.ethAmount),
      bctAmount: parseFloat(p.bctAmount),
      status: p.status === 'pending' ? 'pending' : 'success'
    }))
    setTransactions(mapped)
    const successfulTxs = mapped.filter(tx => tx.status !== 'failed')
    const aggBct = successfulTxs.reduce((s, tx) => s + tx.bctAmount, 0)
    const aggEth = successfulTxs.reduce((s, tx) => s + tx.ethAmount, 0)
    // Prefer backend authoritative user state if available
    const totalBCT = userStateRes?.user?.allocatedTokens ? Number(userStateRes.user.allocatedTokens) / 1e18 : aggBct
    const totalETH = userStateRes?.user?.totalContributedWei ? Number(userStateRes.user.totalContributedWei) / 1e18 : aggEth
    const estimatedValue = totalBCT * 0.014
    setUserStats({
      totalBCTPurchased: totalBCT,
      totalETHSpent: totalETH,
      totalTransactions: mapped.length,
      averagePurchaseSize: successfulTxs.length ? totalETH / successfulTxs.length : 0,
      firstPurchaseDate: successfulTxs.length ? successfulTxs[successfulTxs.length-1].timestamp : null,
      estimatedValue
    })
  }, [wallet, purchasesRes, userStateRes])

  const getStatusIcon = (status: TransactionUI["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-4 h-4 text-secondary" />
      case "pending":
        return <Clock className="w-4 h-4 text-primary animate-pulse" />
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />
    }
  }

  const getStatusBadge = (status: TransactionUI["status"]) => {
    const variants = {
      success: "secondary",
      pending: "default",
      failed: "destructive",
    } as const

    return (
      <Badge variant={variants[status]} className="text-xs">
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const formatHash = (hash: string) => {
    return `${hash.slice(0, 8)}...${hash.slice(-6)}`
  }

  const exportToCSV = () => {
    const headers = ["Date", "Transaction Hash", "ETH Amount", "BCT Amount", "Status", "Gas Fee"]
    const csvData = transactions.map((tx) => [
      tx.timestamp.toISOString(),
      tx.hash,
      tx.ethAmount.toString(),
      tx.bctAmount.toString(),
      tx.status,
      tx.gasFee?.toString() || "N/A",
    ])

    const csvContent = [headers, ...csvData].map((row) => row.join(",")).join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `betchain-transactions-${wallet?.address?.slice(0, 8)}.csv`
    a.click()
    window.URL.revokeObjectURL(url)

    toast({
      title: "Export Successful",
      description: "Transaction history exported to CSV",
    })
  }

  if (!wallet) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 bg-muted/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Coins className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Connect Your Wallet</h3>
          <p className="text-muted-foreground">
            Connect your wallet to view your BCT token balance and transaction history
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* User Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Coins className="w-4 h-4 mr-2" />
              BCT Balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-secondary pulse-neon">
              {userStats.totalBCTPurchased.toLocaleString()}
            </p>
            <p className="text-sm text-muted-foreground">BCT Tokens</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <TrendingUp className="w-4 h-4 mr-2" />
              Total Invested
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{userStats.totalETHSpent.toFixed(3)}</p>
            <p className="text-sm text-muted-foreground">ETH</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Estimated Value</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">${userStats.estimatedValue.toFixed(2)}</p>
            <p className="text-sm text-secondary">USD Value</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border glow-effect">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{userStats.totalTransactions}</p>
            <p className="text-sm text-muted-foreground">Total</p>
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Purchase</p>
                <p className="text-lg font-semibold text-foreground">{userStats.averagePurchaseSize.toFixed(3)} ETH</p>
              </div>
              <TrendingUp className="w-8 h-8 text-primary/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">First Purchase</p>
                <p className="text-lg font-semibold text-foreground">
                  {userStats.firstPurchaseDate ? formatDate(userStats.firstPurchaseDate) : "No purchases yet"}
                </p>
              </div>
              <Calendar className="w-8 h-8 text-secondary/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card className="bg-card border-border glow-effect">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg text-foreground">Transaction History</CardTitle>
            <Button onClick={exportToCSV} variant="outline" size="sm" disabled={transactions.length === 0}>
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
      {loading && <p className="text-xs text-muted-foreground mb-2">Loading purchases...</p>}
      {transactions.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Transaction</TableHead>
                    <TableHead>ETH Amount</TableHead>
                    <TableHead>BCT Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Gas Fee</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="text-sm">{formatDate(tx.timestamp)}</TableCell>
                      <TableCell className="font-mono text-sm">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(tx.status)}
                          <span>{formatHash(tx.hash)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-semibold">{tx.ethAmount} ETH</TableCell>
                      <TableCell className="text-sm font-semibold text-secondary">
                        {tx.bctAmount.toLocaleString()} BCT
                      </TableCell>
                      <TableCell>{getStatusBadge(tx.status)}</TableCell>
                      <TableCell className="text-sm">{tx.gasFee ? `${tx.gasFee} ETH` : "Pending"}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(`https://etherscan.io/tx/${tx.hash}`, "_blank")}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-muted/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No Transactions Yet</h3>
              <p className="text-muted-foreground">
                Your transaction history will appear here after you make your first purchase
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Portfolio Summary */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Portfolio Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-primary/5 rounded-lg p-4 border border-primary/20">
              <h4 className="text-sm font-semibold text-foreground mb-2">Token Allocation</h4>
              <p className="text-xs text-muted-foreground mb-1">
                You own {((userStats.totalBCTPurchased / 20000000) * 100).toFixed(4)}% of total IDO supply
              </p>
              <div className="w-full bg-muted/20 rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((userStats.totalBCTPurchased / 20000000) * 100, 100)}%` }}
                />
              </div>
            </div>

            <div className="bg-secondary/5 rounded-lg p-4 border border-secondary/20">
              <h4 className="text-sm font-semibold text-foreground mb-2">Vesting Schedule</h4>
              <p className="text-xs text-muted-foreground">
                Tokens will be available for claim 24 hours after IDO ends
              </p>
            </div>

            <div className="bg-muted/5 rounded-lg p-4 border border-border">
              <h4 className="text-sm font-semibold text-foreground mb-2">Next Steps</h4>
              <p className="text-xs text-muted-foreground">Join our Discord for updates on token claim process</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
