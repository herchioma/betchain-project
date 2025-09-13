"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useWeb3 } from "@/components/web3-provider"
import { Wallet, ChevronDown, Copy, ExternalLink, Power } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"

export function WalletConnectButton() {
  const { wallet, isConnecting, connectWallet, disconnectWallet } = useWeb3()
  const { toast } = useToast()
  const [showWalletOptions, setShowWalletOptions] = useState(false)

  const handleConnect = async (walletType: "metamask" | "walletconnect" | "coinbase") => {
    try {
      await connectWallet(walletType)
      toast({
        title: "Wallet Connected",
        description: "Successfully connected to your wallet",
      })
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Failed to connect wallet",
        variant: "destructive",
      })
    }
    setShowWalletOptions(false)
  }

  const copyAddress = () => {
    if (wallet?.address) {
      navigator.clipboard.writeText(wallet.address)
      toast({
        title: "Address Copied",
        description: "Wallet address copied to clipboard",
      })
    }
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  if (wallet) {
    return (
      <Card className="bg-card border-border glow-effect">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-secondary rounded-full pulse-neon"></div>
              <div>
                <p className="text-sm font-medium text-foreground">{formatAddress(wallet.address)}</p>
                <p className="text-xs text-muted-foreground">{wallet.balance} ETH</p>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={copyAddress}>
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Address
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => window.open(`https://etherscan.io/address/${wallet.address}`, "_blank")}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View on Etherscan
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={disconnectWallet} className="text-destructive">
                  <Power className="w-4 h-4 mr-2" />
                  Disconnect
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mt-2">
            <Badge variant="secondary" className="text-xs">
              {wallet.network}
            </Badge>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (showWalletOptions) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="p-4 space-y-2">
          <h3 className="text-sm font-medium text-foreground mb-3">Connect Wallet</h3>

          <Button
            onClick={() => handleConnect("metamask")}
            disabled={isConnecting}
            className="w-full justify-start bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <img src="/metamask-logo.jpg" alt="MetaMask" className="w-5 h-5 mr-2" />
            MetaMask
          </Button>

          <Button
            onClick={() => handleConnect("walletconnect")}
            disabled={isConnecting}
            variant="outline"
            className="w-full justify-start"
          >
            <img src="/walletconnect-logo.jpg" alt="WalletConnect" className="w-5 h-5 mr-2" />
            WalletConnect
          </Button>

          <Button
            onClick={() => handleConnect("coinbase")}
            disabled={isConnecting}
            variant="outline"
            className="w-full justify-start"
          >
            <img src="/coinbase-logo.jpg" alt="Coinbase" className="w-5 h-5 mr-2" />
            Coinbase Wallet
          </Button>

          <Button onClick={() => setShowWalletOptions(false)} variant="ghost" className="w-full mt-2">
            Cancel
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Button
      onClick={() => setShowWalletOptions(true)}
      disabled={isConnecting}
      className="bg-primary hover:bg-primary/90 text-primary-foreground glow-effect"
    >
      <Wallet className="w-4 h-4 mr-2" />
      {isConnecting ? "Connecting..." : "Connect Wallet"}
    </Button>
  )
}
