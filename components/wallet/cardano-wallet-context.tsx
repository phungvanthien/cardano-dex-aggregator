"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import type { Token as BalanceToken } from "@/lib/cardano-balance"

// CIP-30 Wallet API Types
interface CIP30Wallet {
  name: string
  icon: string
  version: string
  enable: () => Promise<CIP30API>
  isEnabled: () => Promise<boolean>
  [key: string]: any
}

interface CIP30API {
  getNetworkId: () => Promise<number>
  getUtxos: (amount?: string, paginate?: any) => Promise<string[] | undefined>
  getBalance: () => Promise<string>
  getUsedAddresses: (paginate?: any) => Promise<string[]>
  getUnusedAddresses: () => Promise<string[]>
  getChangeAddress: () => Promise<string>
  getRewardAddresses: () => Promise<string[]>
  signTx: (tx: string, partialSign?: boolean) => Promise<string>
  signData: (addr: string, payload: string) => Promise<DataSignature>
  submitTx: (tx: string) => Promise<string>
  [key: string]: any
}

interface DataSignature {
  signature: string
  key: string
}

type WalletType = 'lace' | 'nami' | 'eternl' | 'flint' | 'yoroi' | 'nufi' | 'gero' | 'begin'

interface WalletInfo {
  type: WalletType
  name: string
  icon: string
  installed: boolean
  enabled: boolean
  api?: CIP30API
}

interface CardanoWalletContextType {
  // Current wallet state
  connected: boolean
  walletType: WalletType | null
  address: string | null
  addresses: string[]
  network: 'mainnet' | 'testnet' | null
  balance: string | null
  // Signature verification
  hasSignature: boolean
  signature: DataSignature | null
  
  // Available wallets
  availableWallets: WalletInfo[]
  
  // Connection methods
  connect: (walletType: WalletType) => Promise<void>
  disconnect: () => void
  refresh: () => Promise<void>
  requestSignature: () => Promise<void>
  
  // Transaction methods
  signTransaction: (tx: string, partialSign?: boolean) => Promise<string>
  submitTransaction: (tx: string) => Promise<string>
  signData: (addr: string, payload: string) => Promise<DataSignature>
  
  // Balance methods
  getTokenBalance: (tokenAddress: string, decimals: number) => Promise<string>
  getTokenBalances: (tokens: BalanceToken[]) => Promise<Record<string, string>>
  getApi: () => CIP30API | null
  
  // Status
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error'
  error: string | null
}

const CardanoWalletContext = createContext<CardanoWalletContextType | undefined>(undefined)

export const useCardanoWallet = () => {
  const context = useContext(CardanoWalletContext)
  if (!context) {
    throw new Error("useCardanoWallet must be used within CardanoWalletProvider")
  }
  return context
}

// Wallet configurations
const WALLET_CONFIGS: Record<WalletType, { name: string; id: string; url: string }> = {
  lace: { name: 'Lace', id: 'lace', url: 'https://www.lace.io/' },
  nami: { name: 'Nami', id: 'nami', url: 'https://namiwallet.io/' },
  eternl: { name: 'Eternl', id: 'eternl', url: 'https://eternl.io/' },
  flint: { name: 'Flint', id: 'flint', url: 'https://flint-wallet.com/' },
  yoroi: { name: 'Yoroi', id: 'yoroi', url: 'https://yoroi-wallet.com/' },
  nufi: { name: 'NuFi', id: 'nufi', url: 'https://nu.fi/' },
  gero: { name: 'Gero', id: 'gero', url: 'https://gerowallet.io/' },
  begin: { name: 'Begin', id: 'begin', url: 'https://begin.app/' },
}

export const CardanoWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [connected, setConnected] = useState(false)
  const [walletType, setWalletType] = useState<WalletType | null>(null)
  const [address, setAddress] = useState<string | null>(null)
  const [addresses, setAddresses] = useState<string[]>([])
  const [network, setNetwork] = useState<'mainnet' | 'testnet' | null>(null)
  const [balance, setBalance] = useState<string | null>(null)
  const [availableWallets, setAvailableWallets] = useState<WalletInfo[]>([])
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected')
  const [error, setError] = useState<string | null>(null)
  const [currentAPI, setCurrentAPI] = useState<CIP30API | null>(null)
  const [isMounted, setIsMounted] = useState(false)
  const [signature, setSignature] = useState<DataSignature | null>(null)
  const [shouldSkipSignature, setShouldSkipSignature] = useState(true)

  // Mark component as mounted (client-side only)
  useEffect(() => {
    setIsMounted(true)
    // Small delay to ensure all client-side code is ready
    const timer = setTimeout(() => {
      setShouldSkipSignature(false)
    }, 100)
    return () => clearTimeout(timer)
  }, [])

  // Check for available wallets (CIP-30 standard: window.cardano.{walletName})
  const checkAvailableWallets = useCallback(() => {
    if (typeof window === "undefined" || !isMounted) return

    try {
      const cardano = (window as any).cardano
      if (!cardano || typeof cardano !== 'object') {
        setAvailableWallets([])
        return
      }

      const wallets: WalletInfo[] = []
      
      // Check each supported wallet
      Object.entries(WALLET_CONFIGS).forEach(([type, config]) => {
        const walletType = type as WalletType
        const walletObj = cardano[config.id] as CIP30Wallet | undefined
        
        if (walletObj && typeof walletObj === 'object') {
          wallets.push({
            type: walletType,
            name: walletObj.name || config.name,
            icon: walletObj.icon || '',
            installed: true,
            enabled: false, // Will be checked separately
          })
        }
      })

      setAvailableWallets(wallets)
    } catch (err) {
      console.error("Error checking available wallets:", err)
    }
  }, [isMounted])

  // Check if wallet is enabled
  const checkWalletEnabled = useCallback(async (walletType: WalletType): Promise<boolean> => {
    if (typeof window === "undefined") return false

    try {
      const cardano = (window as any).cardano
      const config = WALLET_CONFIGS[walletType]
      const wallet = cardano?.[config.id] as CIP30Wallet | undefined

      if (!wallet || typeof wallet.isEnabled !== 'function') return false

      const isEnabled = await Promise.race([
        wallet.isEnabled(),
        new Promise<boolean>((resolve) => 
          setTimeout(() => resolve(false), 2000)
        )
      ])

      return isEnabled
    } catch (err) {
      console.error(`Error checking if ${walletType} is enabled:`, err)
      return false
    }
  }, [])

  // Check available wallets on mount and when window.cardano changes
  useEffect(() => {
    if (!isMounted) return

    checkAvailableWallets()

    // Poll for wallet injection (some wallets inject after page load)
    const interval = setInterval(() => {
      checkAvailableWallets()
    }, 2000)

    // Stop polling after 10 seconds
    const timeout = setTimeout(() => {
      clearInterval(interval)
    }, 10000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [isMounted, checkAvailableWallets])

  // Connect to wallet
  const connect = useCallback(async (walletType: WalletType) => {
    if (typeof window === "undefined" || !isMounted) {
      throw new Error("Wallet connection can only be initiated on client side")
    }

    try {
      setConnectionStatus('connecting')
      setError(null)

      const cardano = (window as any).cardano
      const config = WALLET_CONFIGS[walletType]
      
      if (!cardano || !cardano[config.id]) {
        throw new Error(`${config.name} wallet not found. Please install the extension from ${config.url}`)
      }

      const wallet = cardano[config.id] as CIP30Wallet

      // Check if enable method exists
      if (typeof wallet.enable !== 'function') {
        throw new Error(`${config.name} wallet does not support CIP-30. Please update your wallet extension.`)
      }

      console.log(`🔌 Connecting to ${config.name} wallet...`)

      // Enable wallet (CIP-30 standard)
      const api = await Promise.race([
        wallet.enable(),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error("Connection timeout. Please approve the connection in your wallet.")), 20000)
        )
      ]) as CIP30API

      if (!api || typeof api !== 'object') {
        throw new Error("Invalid API object returned from wallet.enable()")
      }

      console.log(`✅ ${config.name} wallet enabled`)

      // Get network ID
      let networkId = 1 // Default to mainnet
      if (typeof api.getNetworkId === 'function') {
        try {
          networkId = await Promise.race([
            api.getNetworkId(),
            new Promise<number>((resolve) => setTimeout(() => resolve(1), 3000))
          ])
        } catch (err) {
          console.warn("Failed to get network ID, defaulting to mainnet:", err)
        }
      }

      // Get addresses (CIP-30 standard)
      let walletAddresses: string[] = []
      
      // Helper function to check if error is a Blockfrost/internal wallet error (non-critical)
      const isNonCriticalError = (err: any): boolean => {
        if (!err) return false
        const errorMessage = err.message || err.toString() || ''
        const errorName = err.name || ''
        // Blockfrost errors are internal wallet errors, not critical for connection
        return errorMessage.includes('Blockfrost') || 
               errorMessage.includes('BLOCKFROST') ||
               errorName === 'ProviderError' ||
               errorMessage.includes('Failed to fetch') ||
               errorMessage.includes('UNKNOWN')
      }
      
      if (typeof api.getUsedAddresses === 'function') {
        try {
          walletAddresses = await Promise.race([
            api.getUsedAddresses(),
            new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 10000))
          ])
          
          // Validate addresses array
          if (Array.isArray(walletAddresses)) {
            walletAddresses = walletAddresses.filter(addr => addr && typeof addr === 'string' && addr.length > 0)
          } else {
            walletAddresses = []
          }
        } catch (err: any) {
          // Only log if it's not a Blockfrost/internal error (those are expected for some wallets)
          if (!isNonCriticalError(err)) {
            console.warn("Failed to get used addresses:", err?.message || err)
          } else {
            console.debug("Wallet getUsedAddresses returned Blockfrost error (non-critical, will use fallback):", err?.message || err?.name)
          }
          walletAddresses = []
        }
      }

      // Fallback to getUnusedAddresses if getUsedAddresses returns empty
      if (walletAddresses.length === 0 && typeof api.getUnusedAddresses === 'function') {
        try {
          const unusedAddresses = await Promise.race([
            api.getUnusedAddresses(),
            new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 10000))
          ])
          
          if (Array.isArray(unusedAddresses)) {
            walletAddresses = unusedAddresses.filter(addr => addr && typeof addr === 'string' && addr.length > 0)
          }
        } catch (err: any) {
          if (!isNonCriticalError(err)) {
            console.warn("Failed to get unused addresses:", err?.message || err)
          } else {
            console.debug("Wallet getUnusedAddresses returned Blockfrost error (non-critical):", err?.message || err?.name)
          }
        }
      }

      // Last resort: try getChangeAddress
      if (walletAddresses.length === 0 && typeof api.getChangeAddress === 'function') {
        try {
          const changeAddr = await Promise.race([
            api.getChangeAddress(),
            new Promise<string>((resolve) => setTimeout(() => resolve(''), 10000))
          ])
          if (changeAddr && typeof changeAddr === 'string' && changeAddr.length > 0) {
            walletAddresses = [changeAddr]
          }
        } catch (err: any) {
          if (!isNonCriticalError(err)) {
            console.warn("Failed to get change address:", err?.message || err)
          } else {
            console.debug("Wallet getChangeAddress returned Blockfrost error (non-critical):", err?.message || err?.name)
          }
        }
      }
      
      // If still no addresses, try getRewardAddresses as last fallback
      if (walletAddresses.length === 0 && typeof api.getRewardAddresses === 'function') {
        try {
          const rewardAddresses = await Promise.race([
            api.getRewardAddresses(),
            new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 10000))
          ])
          if (Array.isArray(rewardAddresses) && rewardAddresses.length > 0) {
            walletAddresses = rewardAddresses.filter(addr => addr && typeof addr === 'string' && addr.length > 0)
          }
        } catch (err: any) {
          if (!isNonCriticalError(err)) {
            console.warn("Failed to get reward addresses:", err?.message || err)
          }
        }
      }

      // Convert addresses to string array (handle both bech32 and hex formats)
      const processedAddresses = walletAddresses
        .map((addr: any) => {
          if (typeof addr === 'string') return addr.trim()
          if (addr && typeof addr === 'object' && addr.address) return String(addr.address).trim()
          return String(addr).trim()
        })
        .filter((addr: string) => addr && addr.length > 0)

      if (processedAddresses.length === 0) {
        throw new Error("Could not retrieve addresses from wallet. Please ensure your wallet is set up correctly.")
      }

      // Get balance (optional, for display)
      let walletBalance: string | null = null
      if (typeof api.getBalance === 'function') {
        try {
          walletBalance = await Promise.race([
            api.getBalance(),
            new Promise<string>((resolve) => setTimeout(() => resolve(''), 5000))
          ]) as string
        } catch (err) {
          console.warn("Failed to get balance:", err)
        }
      }

      // Update state
      setCurrentAPI(api)
      setWalletType(walletType)
      setAddress(processedAddresses[0])
      setAddresses(processedAddresses)
      setNetwork(networkId === 0 ? 'testnet' : 'mainnet')
      setBalance(walletBalance)
      setConnected(true)
      setConnectionStatus('connected')

      console.log(`✅ Successfully connected to ${config.name} wallet`, {
        address: processedAddresses[0],
        addresses: processedAddresses.length,
        network: networkId === 0 ? 'testnet' : 'mainnet',
      })

      // Update available wallets to mark this one as enabled
      setAvailableWallets(prev => 
        prev.map(w => w.type === walletType ? { ...w, enabled: true, api } : w)
      )

      // Post-connect signature prompt (CIP-30 signData) - defer to avoid hydration issues
      // Request signature asynchronously after connection is established and hydration is complete
      // Use setTimeout to defer signature request until after React hydration completes
      if (isMounted && typeof window !== 'undefined' && !shouldSkipSignature) {
        setTimeout(async () => {
          try {
            const primaryAddr = processedAddresses[0]
            if (primaryAddr && typeof api.signData === 'function') {
              // Generate payload only when actually needed (client-side only)
              const timestamp = new Date().toISOString()
              const nonce = Math.random().toString(36).slice(2)
              const payloadText = `Dexonic Wallet Connect\nDomain: ${window.location.host}\nTime: ${timestamp}\nNonce: ${nonce}`
              // Convert payload string to hex bytes as required by CIP-30
              const payloadHex = Buffer.from(payloadText, 'utf8').toString('hex')
              const sig = await Promise.race([
                api.signData(primaryAddr, payloadHex),
                new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Signature timeout')), 30000))
              ]) as DataSignature
              setSignature(sig)
              console.log('✅ Signature captured on connect')
            }
          } catch (sigErr: any) {
            console.warn('Signature request skipped or failed:', sigErr?.message || sigErr)
            // Non-fatal: user may decline
          }
        }, 2000) // Delay to ensure hydration is complete
      }

    } catch (err: any) {
      console.error(`❌ Failed to connect to ${walletType}:`, err)
      setError(err.message || "Failed to connect to wallet")
      setConnectionStatus('error')
      setConnected(false)
      setWalletType(null)
      setAddress(null)
      setAddresses([])
      setNetwork(null)
      setBalance(null)
      setCurrentAPI(null)
      throw err
    }
  }, [isMounted])

  // Disconnect wallet
  const disconnect = useCallback(() => {
    setConnected(false)
    setWalletType(null)
    setAddress(null)
    setAddresses([])
    setNetwork(null)
    setBalance(null)
    setCurrentAPI(null)
    setConnectionStatus('disconnected')
    setError(null)
    setSignature(null)

    // Update available wallets
    setAvailableWallets(prev => 
      prev.map(w => ({ ...w, enabled: false, api: undefined }))
    )
  }, [])

  // Refresh wallet state
  const refresh = useCallback(async () => {
    if (!connected || !walletType || !currentAPI) return

    try {
      // Re-check if wallet is still enabled
      const isEnabled = await checkWalletEnabled(walletType)
      if (!isEnabled) {
        disconnect()
        return
      }

      // Refresh addresses
      if (typeof currentAPI.getUsedAddresses === 'function') {
        try {
          const addresses = await Promise.race([
            currentAPI.getUsedAddresses(),
            new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 10000))
          ])
          
          const processedAddresses = (Array.isArray(addresses) ? addresses : [])
            .map((addr: any) => {
              if (typeof addr === 'string') return addr.trim()
              if (addr && typeof addr === 'object' && addr.address) return String(addr.address).trim()
              return String(addr).trim()
            })
            .filter((addr: string) => addr && addr.length > 0)

          if (processedAddresses.length > 0) {
            setAddress(processedAddresses[0])
            setAddresses(processedAddresses)
          }
        } catch (err: any) {
          // Silently handle Blockfrost/internal errors in refresh (non-critical)
          const errorMessage = err?.message || err?.toString() || ''
          if (!errorMessage.includes('Blockfrost') && !errorMessage.includes('BLOCKFROST')) {
            console.warn("Failed to refresh addresses:", err?.message || err)
          }
        }
      }

      // Refresh balance
      if (typeof currentAPI.getBalance === 'function') {
        const newBalance = await currentAPI.getBalance()
        setBalance(newBalance)
      }
    } catch (err) {
      console.error("Failed to refresh wallet state:", err)
      // Don't disconnect on refresh error, might be temporary
    }
  }, [connected, walletType, currentAPI, checkWalletEnabled, disconnect])

  // Sign transaction
  const signTransaction = useCallback(async (tx: string, partialSign: boolean = false): Promise<string> => {
    if (!currentAPI || typeof currentAPI.signTx !== 'function') {
      throw new Error("Wallet not connected or does not support transaction signing")
    }

    try {
      const signedTx = await currentAPI.signTx(tx, partialSign)
      return signedTx
    } catch (err: any) {
      console.error("Transaction signing failed:", err)
      throw new Error(err.message || "Failed to sign transaction")
    }
  }, [currentAPI])

  // Submit transaction
  const submitTransaction = useCallback(async (tx: string): Promise<string> => {
    if (!currentAPI || typeof currentAPI.submitTx !== 'function') {
      throw new Error("Wallet not connected or does not support transaction submission")
    }

    try {
      const txHash = await currentAPI.submitTx(tx)
      return txHash
    } catch (err: any) {
      console.error("Transaction submission failed:", err)
      throw new Error(err.message || "Failed to submit transaction")
    }
  }, [currentAPI])

  // Sign data
  const signData = useCallback(async (addr: string, payload: string): Promise<DataSignature> => {
    if (!currentAPI || typeof currentAPI.signData !== 'function') {
      throw new Error("Wallet not connected or does not support data signing")
    }

    try {
      const signature = await currentAPI.signData(addr, payload)
      return signature
    } catch (err: any) {
      console.error("Data signing failed:", err)
      throw new Error(err.message || "Failed to sign data")
    }
  }, [currentAPI])

  // Public helper to request a signature manually
  const requestSignature = useCallback(async (): Promise<void> => {
    if (typeof window === 'undefined') throw new Error('Can only request signature on client side')
    if (!currentAPI || !address) throw new Error('Wallet not connected')
    if (typeof currentAPI.signData !== 'function') throw new Error('Wallet does not support signData')
    // Generate payload only when function is called (not during render)
    const timestamp = new Date().toISOString()
    const nonce = Math.random().toString(36).slice(2)
    const payloadText = `Dexonic Verify\nDomain: ${window.location.host}\nTime: ${timestamp}\nNonce: ${nonce}`
    const payloadHex = Buffer.from(payloadText, 'utf8').toString('hex')
    const sig = await currentAPI.signData(address, payloadHex)
    setSignature(sig)
  }, [currentAPI, address])

  // Get token balance helper
  const getTokenBalance = useCallback(async (tokenAddress: string, decimals: number): Promise<string> => {
    if (!currentAPI || !address) return "0"
    
    // Import balance utility
    const { getTokenBalance: fetchTokenBalance } = await import('@/lib/cardano-balance')
    const token: BalanceToken = {
      address: tokenAddress,
      decimals,
      symbol: '',
      name: '',
      logoUrl: ''
    }
    
    return await fetchTokenBalance(currentAPI, address, token)
  }, [currentAPI, address])

  const getTokenBalancesForList = useCallback(async (tokenList: BalanceToken[]): Promise<Record<string, string>> => {
    if (!currentAPI || !address) return {}

    const { getTokenBalances: fetchTokenBalances } = await import('@/lib/cardano-balance')
    return await fetchTokenBalances(currentAPI, address, tokenList)
  }, [currentAPI, address])

  // Get API helper
  const getApi = useCallback((): CIP30API | null => {
    return currentAPI
  }, [currentAPI])

  // Note: Auto-reconnect on mount is disabled to avoid unexpected connection prompts
  // Users should explicitly connect their wallet when needed

  const value: CardanoWalletContextType = {
    connected,
    walletType,
    address,
    addresses,
    network,
    balance,
    hasSignature: !!signature,
    signature,
    availableWallets,
    connect,
    disconnect,
    refresh,
    requestSignature,
    signTransaction,
    submitTransaction,
    signData,
    getTokenBalance,
    getTokenBalances: getTokenBalancesForList,
    getApi,
    connectionStatus,
    error,
  }

  return (
    <CardanoWalletContext.Provider value={value}>
      {children}
    </CardanoWalletContext.Provider>
  )
}

