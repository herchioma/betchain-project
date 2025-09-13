"use client"

import { useState, useCallback, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'
import { ethers } from 'ethers'
import { useWeb3 } from '@/components/web3-provider'
import { useToast } from '@/hooks/use-toast'
import { useUserState, useSaleStatus } from '@/hooks/use-api'

interface ClaimState {
  status: 'idle' | 'pending' | 'success' | 'error'
  txHash?: string
  error?: string
}

interface PublicConfig { chainId: number; idoAddress: string; tokenAddress?: string }

export function ClaimPanel() {
  const { wallet } = useWeb3()
  const { toast } = useToast()
  const { data: userStateRes, refresh: refreshUser } = useUserState(wallet?.address)
  const { data: saleStatus } = useSaleStatus()
  const [claimState, setClaimState] = useState<ClaimState>({ status: 'idle' })
  const [config, setConfig] = useState<PublicConfig | null>(null)
  const [loadingConfig, setLoadingConfig] = useState(false)

  // Fetch /api/config once
  useEffect(() => {
    let ignore = false
    ;(async () => {
      if (loadingConfig || config) return
      setLoadingConfig(true)
      try {
        const res = await fetch('/api/config', { cache: 'no-store' })
        if (!res.ok) throw new Error('Config fetch failed')
        const json = await res.json()
        if (!ignore) setConfig({ chainId: json.chainId, idoAddress: json.idoAddress, tokenAddress: json.tokenAddress })
      } catch (e: any) {
        if (!ignore) toast({ title: 'Config Error', description: e.message, variant: 'destructive' })
      } finally {
        if (!ignore) setLoadingConfig(false)
      }
    })()
    return () => { ignore = true }
  }, [config, loadingConfig, toast])

  const remaining = userStateRes?.user?.derived?.remainingAllocationTokens as string | undefined
  const hasAllocation = !!remaining && remaining !== '0'
  const saleEnded = saleStatus ? (Date.now() / 1000) > saleStatus.endTime : false

  const ensureNetwork = useCallback(async () => {
    if (!config?.chainId) return
    if (!(window as any).ethereum) return
    const currentHex = await (window as any).ethereum.request({ method: 'eth_chainId' })
    if (parseInt(currentHex, 16) !== config.chainId) {
      await (window as any).ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x' + config.chainId.toString(16) }]
      })
    }
  }, [config])

  const sendClaimTx = useCallback(async (): Promise<string> => {
    if (!config) throw new Error('Config not loaded')
    if (!(window as any).ethereum) throw new Error('No wallet provider')
    if (!config.idoAddress || !/^0x[a-fA-F0-9]{40}$/.test(config.idoAddress)) {
      throw new Error('IDO contract address is not configured')
    }
    await ensureNetwork()
    const provider = new ethers.BrowserProvider((window as any).ethereum)
    const signer = await provider.getSigner()
    const ido = new ethers.Contract(config.idoAddress, ['function claim()'], signer)
    const tx = await ido.claim()
    return tx.hash as string
  }, [config, ensureNetwork])

  const handleClaim = async () => {
    if (!wallet) { toast({ title: 'Wallet Not Connected', description: 'Connect your wallet first', variant: 'destructive' }); return }
    if (!saleEnded) { toast({ title: 'Sale Active', description: 'Claiming starts after sale ends', variant: 'destructive' }); return }
    if (!hasAllocation) { toast({ title: 'Nothing to Claim', description: 'Your claimable balance is zero', variant: 'destructive' }); return }
    setClaimState({ status: 'pending' })
    try {
      const txHash = await sendClaimTx()
      // Fire and forget backend confirmation (optimistic)
      fetch('/api/claims/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wallet: wallet.address, txHash }) }).catch(() => {})
      setClaimState({ status: 'success', txHash })
      toast({ title: 'Claim Submitted', description: 'Waiting for confirmation...' })
      setTimeout(() => refreshUser(), 6000)
    } catch (e: any) {
      setClaimState({ status: 'error', error: e.message })
      toast({ title: 'Claim Failed', description: e.message, variant: 'destructive' })
    }
  }

  const renderClaimStatus = () => {
    if (claimState.status === 'idle') return null
    let icon: JSX.Element
    let message: string
    if (claimState.status === 'pending') {
      icon = <Loader2 className="w-4 h-4 animate-spin" />
      message = 'Claim transaction pending...'
    } else if (claimState.status === 'success') {
      icon = <CheckCircle className="w-4 h-4 text-secondary" />
      message = 'Claim submitted. Balance will update shortly.'
    } else { // error
      icon = <XCircle className="w-4 h-4 text-destructive" />
      message = claimState.error || 'Transaction failed'
    }
    return (
      <div className="flex items-center space-x-2 text-xs mt-2">
        {icon}
        <span>{message}</span>
        {claimState.txHash && (
          <Badge variant="outline" className="font-mono text-[10px]">
            {claimState.txHash.slice(0, 10)}...{claimState.txHash.slice(-6)}
          </Badge>
        )}
      </div>
    )
  }

  return (
    <Card className="bg-card border-border glow-effect">
      <CardHeader>
        <CardTitle className="text-lg text-foreground">Claim Tokens</CardTitle>
        <p className="text-xs text-muted-foreground">Claim your allocated BCT once the sale has ended.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {config && (!config.idoAddress || !/^0x[a-fA-F0-9]{40}$/.test(config.idoAddress)) && (
          <div className="text-xs text-destructive border border-destructive/30 bg-destructive/10 rounded p-3">
            IDO contract address is not configured. Set <code>IDO_CONTRACT_ADDRESS</code> in your environment.
          </div>
        )}
        {!wallet && <p className="text-sm text-muted-foreground">Connect your wallet to view claimable tokens.</p>}
        {wallet && (
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Claimable</span>
              <span className="font-mono">{hasAllocation ? remaining : '0'} BCT</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sale Status</span>
              <span className="font-mono">{saleEnded ? 'Ended' : 'Active'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Network</span>
              <span className="font-mono">{config?.chainId || '...'}</span>
            </div>
          </div>
        )}
        {renderClaimStatus()}
        <div className="pt-2">
          {(claimState.status === 'idle' || claimState.status === 'error') && (
            <Button disabled={!wallet || !saleEnded || !hasAllocation || !config} onClick={handleClaim} className="w-full">
              {claimState.status === 'error' ? 'Retry Claim' : 'Claim Tokens'}
            </Button>
          )}
          {claimState.status === 'success' && (
            <Button variant="outline" className="w-full" onClick={() => setClaimState({ status: 'idle' })}>New Action</Button>
          )}
          {claimState.status === 'pending' && (
            <Button variant="outline" disabled className="w-full">
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...
            </Button>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">If your claim doesn’t appear immediately, it will update once the blockchain event is indexed.</p>
      </CardContent>
    </Card>
  )
}
