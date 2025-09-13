"use client"

import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useWeb3 } from "@/components/web3-provider"
import { useToast } from "@/hooks/use-toast"
import { RewardAnimation } from "@/components/gamification/reward-animation"
import { Loader2, ArrowRight, CheckCircle, XCircle, ExternalLink } from "lucide-react"
import { ethers } from 'ethers'

interface PurchaseState {
  ethAmount: string
  bctAmount: number
  isValidAmount: boolean
  isPurchasing: boolean
  transactionHash: string | null
  transactionStatus: "idle" | "pending" | "success" | "error"
  errorMessage: string
}

interface PublicConfig {
  network: string
  chainId: number
  tokenAddress: string
  idoAddress: string
  version: string
  blockExplorerUrl?: string
  tokenPriceEth?: number
}

export function TokenPurchasePanel() {
  const { wallet } = useWeb3()
  const { toast } = useToast()

  const [showRewardAnimation, setShowRewardAnimation] = useState(false)
  const [purchaseState, setPurchaseState] = useState<PurchaseState>({
    ethAmount: '',
    bctAmount: 0,
    isValidAmount: false,
    isPurchasing: false,
    transactionHash: null,
    transactionStatus: 'idle',
    errorMessage: ''
  })
  const [publicConfig, setPublicConfig] = useState<PublicConfig | null>(null)
  const [tokenPriceEth, setTokenPriceEth] = useState<number>(0.000035)
  const configLoading = useRef(false)

  const MIN_PURCHASE_ETH = 0.05
  const MAX_PURCHASE_ETH = 10

  useEffect(() => {
    if (configLoading.current) return
    configLoading.current = true
    fetch('/api/config', { cache: 'no-store' })
      .then(r => r.json())
      .then(json => { setPublicConfig(json); if (typeof json.tokenPriceEth === 'number') setTokenPriceEth(json.tokenPriceEth) })
      .catch(() => {})
      .finally(()=> { configLoading.current = false })
  }, [])

  useEffect(() => {
    const ethValue = Number.parseFloat(purchaseState.ethAmount) || 0
    const bctValue = ethValue / tokenPriceEth
    const isValid = ethValue >= MIN_PURCHASE_ETH && ethValue <= MAX_PURCHASE_ETH
    setPurchaseState((prev: PurchaseState) => ({ ...prev, bctAmount: bctValue, isValidAmount: isValid }))
  }, [purchaseState.ethAmount, tokenPriceEth])

  const handleEthAmountChange = (value: string) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
  setPurchaseState((prev: PurchaseState) => ({ ...prev, ethAmount: value }))
    }
  }

  const setMaxAmount = () => {
    if (wallet?.balance) {
      const maxAffordable = Math.min(Number.parseFloat(wallet.balance) * 0.95, MAX_PURCHASE_ETH)
  setPurchaseState((prev: PurchaseState) => ({ ...prev, ethAmount: maxAffordable.toFixed(4) }))
    }
  }

  const parseEthToWei = (value: string): bigint => {
    if (!/^\d*(?:\.\d+)?$/.test(value)) throw new Error('Invalid amount format')
    const [w, f=''] = value.split('.')
    const frac = (f + '0'.repeat(18)).slice(0,18)
    return BigInt(w || '0') * 10n**18n + BigInt(frac)
  }

  const ensureCorrectNetwork = useCallback(async (desired: number) => {
    if (!window.ethereum) throw new Error('No provider')
    const currentHex = await window.ethereum.request({ method: 'eth_chainId' })
    const current = Number.parseInt(currentHex, 16)
    if (current !== desired) {
      await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x' + desired.toString(16) }] })
    }
  }, [])

  const sendPurchase = useCallback(async (amountEth: string) => {
    if (!publicConfig) throw new Error('Config not loaded')
    if (!window.ethereum) throw new Error('No injected provider')
    if (!publicConfig.idoAddress || !/^0x[a-fA-F0-9]{40}$/.test(publicConfig.idoAddress)) {
      throw new Error('IDO contract address is not configured')
    }
    await ensureCorrectNetwork(publicConfig.chainId)
    const provider = new ethers.BrowserProvider(window.ethereum)
    const signer = await provider.getSigner()
    const wei = parseEthToWei(amountEth)
    const ido = new ethers.Contract(publicConfig.idoAddress, ['function buy() payable'], signer)
    const tx = await ido.buy({ value: wei })
    return tx.hash as string
  }, [publicConfig, ensureCorrectNetwork])

  const handlePurchase = async () => {
    if (!wallet) {
      toast({ title: 'Wallet Not Connected', description: 'Please connect your wallet to purchase tokens', variant: 'destructive' })
      return
    }
    if (!purchaseState.isValidAmount) {
      toast({ title: 'Invalid Amount', description: `Please enter an amount between ${MIN_PURCHASE_ETH} and ${MAX_PURCHASE_ETH} ETH`, variant: 'destructive' })
      return
    }
  setPurchaseState((prev: PurchaseState) => ({ ...prev, isPurchasing: true, transactionStatus: 'pending', transactionHash: null, errorMessage: '' }))
    try {
      if (!publicConfig) throw new Error('Config not ready')
      const txHash = await sendPurchase(purchaseState.ethAmount)
      fetch('/api/purchases/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: wallet.address, txHash, ethAmount: purchaseState.ethAmount })
      }).catch(err => console.warn('Confirm failed', err))
  setPurchaseState((prev: PurchaseState) => ({ ...prev, isPurchasing: false, transactionStatus: 'success', transactionHash: txHash }))
      setShowRewardAnimation(true)
      toast({ title: 'Transaction Submitted', description: 'Waiting for on-chain confirmation.' })
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Transaction failed'
  setPurchaseState((prev: PurchaseState) => ({ ...prev, isPurchasing: false, transactionStatus: 'error', errorMessage: errorMsg }))
      toast({ title: 'Transaction Failed', description: errorMsg, variant: 'destructive' })
    }
  }

  const resetTransaction = () => {
  setPurchaseState((prev: PurchaseState) => ({ ...prev, transactionStatus: 'idle', transactionHash: null, errorMessage: '', ethAmount: '', bctAmount: 0 }))
  }

  const getStatusIcon = () => {
    switch (purchaseState.transactionStatus) {
      case 'pending': return <Loader2 className="w-5 h-5 animate-spin text-primary" />
      case 'success': return <CheckCircle className="w-5 h-5 text-secondary" />
      case 'error': return <XCircle className="w-5 h-5 text-destructive" />
      default: return null
    }
  }

  const getStatusMessage = () => {
    switch (purchaseState.transactionStatus) {
      case 'pending': return 'Transaction pending... Please wait for confirmation'
      case 'success': return 'Transaction submitted. Awaiting confirmation.'
      case 'error': return purchaseState.errorMessage
      default: return null
    }
  }

  return (
    <>
      <RewardAnimation
        show={showRewardAnimation}
        onComplete={() => setShowRewardAnimation(false)}
        type="purchase"
        amount={Math.floor(purchaseState.bctAmount)}
      />
      <Card className="bg-card border-border glow-effect">
        <CardHeader>
          <CardTitle className="text-xl text-foreground">Buy BCT Tokens</CardTitle>
          <p className="text-sm text-muted-foreground">Purchase BetChain tokens with ETH. Minimum: {MIN_PURCHASE_ETH} ETH, Maximum: {MAX_PURCHASE_ETH} ETH</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {publicConfig && (!publicConfig.idoAddress || !/^0x[a-fA-F0-9]{40}$/.test(publicConfig.idoAddress)) && (
            <div className="text-xs text-destructive border border-destructive/30 bg-destructive/10 rounded p-3">
              IDO contract address is not configured. Set <code>IDO_CONTRACT_ADDRESS</code> in your environment.
            </div>
          )}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="eth-amount" className="text-foreground">ETH Amount</Label>
              <div className="relative">
                <Input id="eth-amount" type="text" placeholder="0.0" value={purchaseState.ethAmount} onChange={(e) => handleEthAmountChange(e.target.value)} className="pr-16 text-lg font-mono" disabled={purchaseState.isPurchasing} />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">ETH</span>
                  {wallet && <Button variant="ghost" size="sm" onClick={setMaxAmount} className="h-6 px-2 text-xs" disabled={purchaseState.isPurchasing}>MAX</Button>}
                </div>
              </div>
              {wallet && <p className="text-xs text-muted-foreground">Available: {wallet.balance} ETH</p>}
            </div>
            <div className="bg-muted/20 rounded-lg p-4 border border-border">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">You will receive:</span>
                <div className="text-right">
                  <p className="text-lg font-bold text-secondary">{purchaseState.bctAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                  <p className="text-xs text-muted-foreground">BCT Tokens</p>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-border/50">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Token Price:</span>
                  <span>{tokenPriceEth} ETH (~$0.014)</span>
                </div>
              </div>
            </div>
            {purchaseState.ethAmount && !purchaseState.isValidAmount && (
              <div className="text-sm text-destructive">
                {Number.parseFloat(purchaseState.ethAmount) < MIN_PURCHASE_ETH ? `Minimum purchase is ${MIN_PURCHASE_ETH} ETH` : `Maximum purchase is ${MAX_PURCHASE_ETH} ETH`}
              </div>
            )}
          </div>
          {purchaseState.transactionStatus !== 'idle' && (
            <Card className="bg-muted/10 border-border">
              <CardContent className="p-4">
                <div className="flex items-start space-x-3">
                  {getStatusIcon()}
                  <div className="flex-1">
                    <p className="text-sm text-foreground">{getStatusMessage()}</p>
                    {purchaseState.transactionHash && (
                      <div className="mt-2 flex items-center space-x-2">
                        <Badge variant="outline" className="font-mono text-xs">{purchaseState.transactionHash.slice(0, 10)}...{purchaseState.transactionHash.slice(-8)}</Badge>
                        <Button variant="ghost" size="sm" onClick={() => { const base = publicConfig?.blockExplorerUrl || 'https://etherscan.io'; window.open(`${base}/tx/${purchaseState.transactionHash}`, '_blank') }} className="h-6 px-2"><ExternalLink className="w-3 h-3" /></Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          <div className="space-y-3">
            {purchaseState.transactionStatus === 'idle' || purchaseState.transactionStatus === 'error' ? (
              <Button onClick={handlePurchase} disabled={!wallet || !purchaseState.isValidAmount || purchaseState.isPurchasing} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground glow-effect" size="lg">
                {purchaseState.isPurchasing ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing Transaction...</>) : (<>Buy BCT Tokens<ArrowRight className="w-4 h-4 ml-2" /></>)}
              </Button>
            ) : (
              <Button onClick={resetTransaction} variant="outline" className="w-full bg-transparent" size="lg">Make Another Purchase</Button>
            )}
            {!wallet && <p className="text-center text-sm text-muted-foreground">Connect your wallet to purchase tokens</p>}
          </div>
          <div className="bg-primary/5 rounded-lg p-4 border border-primary/20">
            <h4 className="text-sm font-semibold text-foreground mb-2">Important Information</h4>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Tokens will be available for claim after IDO ends</li>
              <li>• All transactions are final and non-refundable</li>
              <li>• Gas fees are additional to your purchase amount</li>
              <li>• Ensure you're on the correct network ({publicConfig?.network || 'Required Network'})</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
