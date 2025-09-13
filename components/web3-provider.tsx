"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

// Web3 types
interface WalletInfo {
  address: string
  balance: string
  network: string
  chainId: number
}

interface Web3ContextType {
  wallet: WalletInfo | null
  isConnecting: boolean
  connectWallet: (walletType: "metamask" | "walletconnect" | "coinbase") => Promise<void>
  disconnectWallet: () => void
  switchNetwork: (chainId: number) => Promise<void>
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined)

export function useWeb3() {
  const context = useContext(Web3Context)
  if (!context) {
    throw new Error("useWeb3 must be used within a Web3Provider")
  }
  return context
}

interface Web3ProviderProps {
  children: ReactNode
}

export function Web3Provider({ children }: Web3ProviderProps) {
  const [wallet, setWallet] = useState<WalletInfo | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)

  // Check if wallet is already connected on mount
  useEffect(() => {
    checkConnection()
  }, [])

  const checkConnection = async () => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: "eth_accounts" })
        if (accounts.length > 0) {
          await updateWalletInfo(accounts[0])
        }
      } catch (error) {
        console.error("Error checking wallet connection:", error)
      }
    }
  }

  const updateWalletInfo = async (address: string) => {
    if (!window.ethereum) return

    try {
      const balance = await window.ethereum.request({
        method: "eth_getBalance",
        params: [address, "latest"],
      })

      const chainId = await window.ethereum.request({ method: "eth_chainId" })

      // Convert balance from wei to ETH
      const balanceInEth = (Number.parseInt(balance, 16) / Math.pow(10, 18)).toFixed(4)

      // Get network name
      const networkNames: { [key: string]: string } = {
        "0x1": "Ethereum Mainnet",
        "0x5": "Goerli Testnet",
        "0x11155111": "Sepolia Testnet",
        "0x89": "Polygon Mainnet",
      }

      setWallet({
        address,
        balance: balanceInEth,
        network: networkNames[chainId] || "Unknown Network",
        chainId: Number.parseInt(chainId, 16),
      })
    } catch (error) {
      console.error("Error updating wallet info:", error)
    }
  }

  const connectWallet = async (walletType: "metamask" | "walletconnect" | "coinbase") => {
    setIsConnecting(true)

    try {
      if (walletType === "metamask") {
        if (!window.ethereum) {
          throw new Error("MetaMask is not installed")
        }

        const accounts = await window.ethereum.request({
          method: "eth_requestAccounts",
        })

        if (accounts.length > 0) {
          await updateWalletInfo(accounts[0])
        }
      }
      // TODO: Implement WalletConnect and Coinbase Wallet
      else {
        throw new Error(`${walletType} integration coming soon`)
      }
    } catch (error) {
      console.error("Error connecting wallet:", error)
      throw error
    } finally {
      setIsConnecting(false)
    }
  }

  const disconnectWallet = () => {
    setWallet(null)
  }

  const switchNetwork = async (chainId: number) => {
    if (!window.ethereum) return

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${chainId.toString(16)}` }],
      })

      if (wallet) {
        await updateWalletInfo(wallet.address)
      }
    } catch (error) {
      console.error("Error switching network:", error)
      throw error
    }
  }

  const value: Web3ContextType = {
    wallet,
    isConnecting,
    connectWallet,
    disconnectWallet,
    switchNetwork,
  }

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: any
  }
}
