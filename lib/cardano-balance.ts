/**
 * Cardano Token Balance Utilities
 *
 * Functions to fetch and parse token balances from Cardano wallet
 */

import { C, fromHex } from "lucid-cardano"

// Token interface (match with app/swap/page.tsx)
export interface Token {
  symbol: string
  name: string
  address: string
  decimals: number
  logoUrl: string
}

interface CIP30API {
  getUtxos: (amount?: string, paginate?: any) => Promise<Array<string | Uint8Array | number[]> | undefined>
  getBalance: () => Promise<string>
  [key: string]: any
}

function sanitizeHex(hex: string): string {
  if (!hex) return hex
  return hex.length % 2 === 0 ? hex : `0${hex}`
}

function formatUnits(value: bigint, decimals: number, precision = 6): string {
  if (decimals <= 0) return value.toString()
  const divisor = BigInt(10) ** BigInt(decimals)
  const integerPart = value / divisor
  const remainder = value % divisor

  if (precision === 0) return integerPart.toString()

  const remainderStr = remainder
    .toString()
    .padStart(decimals, "0")
    .slice(0, precision)

  const formatted = `${integerPart.toString()}.${remainderStr}`
  return formatted.replace(/\.0+$/, "")
}

function hexToAssetName(hex: string): C.AssetName | null {
  if (!hex) return null
  try {
    return C.AssetName.from_bytes(fromHex(sanitizeHex(hex)))
  } catch (error) {
    console.warn("Invalid asset name hex:", hex, error)
    return null
  }
}

function utxoToHex(utxo: string | Uint8Array | number[]): string {
  if (typeof utxo === "string") return utxo
  if (utxo instanceof Uint8Array) {
    return Array.from(utxo, (byte) => byte.toString(16).padStart(2, "0")).join("")
  }
  if (Array.isArray(utxo)) {
    return utxo.map((byte) => Number(byte).toString(16).padStart(2, "0")).join("")
  }
  throw new Error("Unsupported UTXO format")
}

/**
 * Known token policy IDs and asset names
 * Some tokens have non-standard policy ID lengths
 */
const KNOWN_TOKENS: Record<string, { policyId: string; assetName: string }> = {
  // MIN token mappings - support both possible formats
  // Format 1: Full address with policy ID (54 chars) + asset name "4d494e" (6 chars) = 60 chars
  // Policy ID: 29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c6 (54 chars)
  // Asset Name: 4d494e (MIN in hex, 6 chars)
  '29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c64d494e': {
    policyId: '29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c6',
    assetName: '4d494e'
  },
  // Also support policy ID prefix matching
  '29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c6': {
    policyId: '29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c6',
    assetName: '4d494e'
  },
  // USDM (USD Meld) token - Moneta stablecoin
  // Policy ID: c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad (56 chars)
  // Asset Name: 0014df105553444d (USDM in hex, 16 chars)
  // Full address: policy ID + asset name = 72 chars
  // Source: https://moneta.global/policy-id/
  'c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad0014df105553444d': {
    policyId: 'c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad',
    assetName: '0014df105553444d'
  },
  // Also support policy ID prefix matching for USDM
  'c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad': {
    policyId: 'c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad',
    assetName: '0014df105553444d'
  },
  // Add more known tokens here if needed
}

/**
 * Parse policy ID and asset name from token address
 * Cardano tokens use format: policyId + assetName (both in hex)
 * Policy ID length can vary (typically 56 chars, but some are shorter like MIN with 54 chars)
 */
function parseTokenAddress(address: string): { policyId: string; assetName: string } | null {
  // ADA (lovelace) is special case
  if (address === "lovelace" || address.toLowerCase() === "lovelace") {
    return { policyId: "", assetName: "lovelace" }
  }

  // Check if this is a known token with specific policy ID/asset name mapping
  // Try exact match first
  if (KNOWN_TOKENS[address]) {
    const tokenInfo = KNOWN_TOKENS[address]
    console.log(`[parseTokenAddress] ✅ Using known token mapping (exact match): policyId=${tokenInfo.policyId.substring(0, 20)}..., assetName=${tokenInfo.assetName}`)
    return tokenInfo
  }
  
  // Also check if address starts with any known policy ID (prefix match)
  // This handles cases where the full address is provided but we need to match by policy ID
  for (const [knownAddress, tokenInfo] of Object.entries(KNOWN_TOKENS)) {
    // Check if address exactly matches known address OR starts with known policy ID
    if (address === knownAddress || address.startsWith(tokenInfo.policyId)) {
      console.log(`[parseTokenAddress] ✅ Using known token mapping: policyId=${tokenInfo.policyId.substring(0, 20)}..., assetName=${tokenInfo.assetName}, full policyId length=${tokenInfo.policyId.length}, address length=${address.length}`)
      // If the address is longer than policy ID, extract asset name from remaining part
      if (address.length > tokenInfo.policyId.length) {
        const extractedAssetName = address.substring(tokenInfo.policyId.length)
        console.log(`[parseTokenAddress] Extracted asset name from address: ${extractedAssetName} (from address length ${address.length} - policy ID length ${tokenInfo.policyId.length})`)
        // Use extracted asset name (it should match the known asset name for this token)
        return { policyId: tokenInfo.policyId, assetName: extractedAssetName }
      }
      // If address length matches policy ID length exactly, use the known asset name
      return tokenInfo
    }
  }

  // For unknown tokens, try to parse:
  // Most tokens have policy ID of 56 characters (28 bytes in hex)
  // But some tokens have shorter policy IDs (like MIN with 54 chars)
  
  // Try common policy ID lengths: 56, 54, 52, 50
  const commonPolicyLengths = [56, 54, 52, 50]
  
  for (const policyLength of commonPolicyLengths) {
    if (address.length >= policyLength) {
      const policyId = address.substring(0, policyLength)
      const assetName = address.length > policyLength ? address.substring(policyLength) : ""
      
      console.log(`[parseTokenAddress] Parsed with policy length ${policyLength}: policyId=${policyId.substring(0, 16)}..., assetName=${assetName || '(empty)'}`)
      return { policyId, assetName }
    }
  }

  // If address is too short, it's invalid
  if (address.length < 50) {
    console.warn(`[parseTokenAddress] Address too short: ${address.length} chars, expected at least 50`)
    return null
  }

  // Fallback: assume 56 char policy ID (most common)
  const policyId = address.substring(0, 56)
  const assetName = address.length > 56 ? address.substring(56) : ""
  
  console.log(`[parseTokenAddress] Using fallback (56 chars): policyId=${policyId.substring(0, 16)}..., assetName=${assetName || '(empty)'}`)
  return { policyId, assetName }
}

/**
 * Fetch ADA balance from wallet API
 * Note: getBalance() may return balance in CBOR hex format
 * We'll try to parse it, but if it fails, we'll use Blockfrost API as fallback
 */
export async function getAdaBalance(api: CIP30API, address: string | null = null): Promise<string> {
  try {
    if (typeof api.getBalance !== 'function') {
      return await getAdaBalanceFromUtxos(api)
    }

    const balance = await api.getBalance()
    if (!balance) {
      const adaFromUtxos = await getAdaBalanceFromUtxos(api)
      if (adaFromUtxos !== null) return adaFromUtxos
      return "0.000000"
    }

    // Try to parse balance - it can be in different formats
    let lovelace: bigint | null = null

    try {
      // Most wallets return balance as a string number (lovelace)
      if (typeof balance === 'string') {
        // Check if it's a pure numeric string
        if (/^\d+$/.test(balance)) {
          // Direct numeric string - this is the most common format
          lovelace = BigInt(balance)
        } else {
          // It might be CBOR hex format - try to decode via UTXOs later
          console.warn("Balance appears to be in CBOR format, attempting UTXO parsing")
          lovelace = null
        }
      } else if (typeof balance === 'number') {
        lovelace = BigInt(Math.floor(balance))
      }
    } catch (parseError) {
      console.warn("Could not parse balance directly, attempting UTXO parsing:", parseError)
      lovelace = null
    }

    // If we successfully parsed the balance, return it
    if (lovelace !== null) {
      return formatUnits(lovelace, 6)
    }

    // Fallback: parse UTXOs directly
    const adaFromUtxos = await getAdaBalanceFromUtxos(api)
    if (adaFromUtxos !== null) return adaFromUtxos

    // Fallback: Use Blockfrost API to get ADA balance
    if (address) {
      try {
        const apiKey = process.env.NEXT_PUBLIC_BLOCKFROST_API_KEY
        if (apiKey) {
          const blockfrostUrl = `https://cardano-mainnet.blockfrost.io/api/v0/addresses/${address}`
          const response = await fetch(blockfrostUrl, {
            headers: {
              'project_id': apiKey
            }
          })

          if (response.ok) {
            const data = await response.json()
            // Find lovelace in amounts array
            if (data.amount && Array.isArray(data.amount)) {
              for (const amount of data.amount) {
                if (amount.unit === 'lovelace') {
                  const lovelaceAmount = BigInt(amount.quantity)
                  return formatUnits(lovelaceAmount, 6)
                }
              }
            }
          }
        }
      } catch (blockfrostError) {
        console.warn("Blockfrost API fallback failed:", blockfrostError)
      }
    }

    return "0"
  } catch (error) {
    console.error("Error fetching ADA balance:", error)
    return "0"
  }
}

/**
 * Fetch token balance using CardanoScan API (free, no API key required)
 * Alternative to Blockfrost for getting token balances
 */
async function getTokenBalanceFromCardanoScan(
  address: string,
  policyId: string,
  assetName: string,
  decimals: number
): Promise<string> {
  try {
    console.log(`[getTokenBalanceFromCardanoScan] 🔄 Fetching from CardanoScan for policyId: ${policyId.substring(0, 20)}..., assetName: ${assetName || '(empty)'}`)
    
    // CardanoScan API endpoint for address
    const cardanoScanUrl = `https://api.cardanoscan.io/api/v1/addresses/${address}`
    
    const response = await fetch(cardanoScanUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(10000) // 10 second timeout
    })
    
    if (!response.ok) {
      console.warn(`[getTokenBalanceFromCardanoScan] ❌ CardanoScan API error: ${response.status} ${response.statusText}`)
      return "0"
    }
    
    const data = await response.json()
    
    // CardanoScan returns tokens in a different format
    // Check if data has tokens array or balance information
    if (data.tokens && Array.isArray(data.tokens)) {
      const assetUnit = sanitizeHex(policyId) + (assetName ? sanitizeHex(assetName) : '')
      
      for (const token of data.tokens) {
        if (token.unit === assetUnit || token.fingerprint) {
          const quantity = BigInt(token.quantity || token.amount || 0)
          const balance = Number(quantity) / Math.pow(10, decimals)
          console.log(`[getTokenBalanceFromCardanoScan] ✅ Found token! Quantity: ${quantity}, Balance: ${balance.toFixed(6)}`)
          return balance.toFixed(6)
        }
      }
    }
    
    console.warn(`[getTokenBalanceFromCardanoScan] ⚠️ Token not found in CardanoScan response`)
    return "0"
  } catch (error: any) {
    console.warn(`[getTokenBalanceFromCardanoScan] ❌ Error:`, error?.message || error)
    return "0"
  }
}

/**
 * Fetch token balance using Cexplorer API (free alternative)
 */
async function getTokenBalanceFromCexplorer(
  address: string,
  policyId: string,
  assetName: string,
  decimals: number
): Promise<string> {
  try {
    console.log(`[getTokenBalanceFromCexplorer] 🔄 Fetching from Cexplorer for policyId: ${policyId.substring(0, 20)}..., assetName: ${assetName || '(empty)'}`)
    
    // Cexplorer API endpoint
    const cexplorerUrl = `https://api.cexplorer.io/api/address/${address}/balance`
    
    const response = await fetch(cexplorerUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(10000)
    })
    
    if (!response.ok) {
      console.warn(`[getTokenBalanceFromCexplorer] ❌ Cexplorer API error: ${response.status}`)
      return "0"
    }
    
    const data = await response.json()
    
    // Cexplorer format may vary, try to find token in response
    if (data.balance && Array.isArray(data.balance)) {
      const assetUnit = sanitizeHex(policyId) + (assetName ? sanitizeHex(assetName) : '')
      
      for (const asset of data.balance) {
        if (asset.unit === assetUnit || asset.policy_id === policyId) {
          const quantity = BigInt(asset.quantity || asset.amount || 0)
          const balance = Number(quantity) / Math.pow(10, decimals)
          console.log(`[getTokenBalanceFromCexplorer] ✅ Found token! Balance: ${balance.toFixed(6)}`)
          return balance.toFixed(6)
        }
      }
    }
    
    return "0"
  } catch (error: any) {
    console.warn(`[getTokenBalanceFromCexplorer] ❌ Error:`, error?.message || error)
    return "0"
  }
}

/**
 * Fetch token balance using Blockfrost API
 * Note: Requires Blockfrost API key for production use
 */
async function getTokenBalanceFromBlockfrost(
  address: string,
  policyId: string,
  assetName: string,
  decimals: number
): Promise<string> {
  try {
    const apiKey = process.env.NEXT_PUBLIC_BLOCKFROST_API_KEY
    if (!apiKey) {
      console.warn(`[getTokenBalanceFromBlockfrost] ⚠️ Blockfrost API key not found. Cannot fetch balance from Blockfrost.`)
      return "0"
    }
    
    console.log(`[getTokenBalanceFromBlockfrost] 🔄 Fetching from Blockfrost for policyId: ${policyId.substring(0, 20)}..., assetName: ${assetName || '(empty)'}`)

    const blockfrostUrl = `https://cardano-mainnet.blockfrost.io/api/v0/addresses/${address}`

    const response = await fetch(blockfrostUrl, {
      headers: {
        'project_id': apiKey
      }
    })

    if (!response.ok) {
      // If Blockfrost fails, return 0
      console.warn(`[getTokenBalanceFromBlockfrost] ❌ Blockfrost API error: ${response.status} ${response.statusText}`)
      return "0"
    }

    const data = await response.json()
    console.log(`[getTokenBalanceFromBlockfrost] 📦 Blockfrost response for address ${address.substring(0, 20)}...:`, {
      amountCount: data.amount?.length || 0,
      hasAmounts: !!data.amount && Array.isArray(data.amount)
    })

    // Construct asset unit (policyId + assetName in hex)
    const sanitizedPolicyId = sanitizeHex(policyId)
    const sanitizedAssetName = assetName ? sanitizeHex(assetName) : ''
    const assetUnit = sanitizedPolicyId + sanitizedAssetName
    
    console.log(`[getTokenBalanceFromBlockfrost] 🔍 Looking for asset unit: ${assetUnit.substring(0, 40)}... (policyId: ${sanitizedPolicyId.length} chars, assetName: ${sanitizedAssetName.length} chars)`)

    // Find the token in amounts array
    if (data.amount && Array.isArray(data.amount)) {
      console.log(`[getTokenBalanceFromBlockfrost] 🔍 Checking ${data.amount.length} assets in Blockfrost response...`)
      
      for (const amount of data.amount) {
        console.log(`[getTokenBalanceFromBlockfrost]   Asset unit: ${amount.unit?.substring(0, 40)}... (length: ${amount.unit?.length || 0})`)
        
        if (amount.unit === assetUnit) {
          const quantity = BigInt(amount.quantity)
          const balance = Number(quantity) / Math.pow(10, decimals)
          console.log(`[getTokenBalanceFromBlockfrost] ✅ Found token! Quantity: ${quantity}, Balance: ${balance.toFixed(6)}`)
          return balance.toFixed(6)
        }
      }
      
      console.warn(`[getTokenBalanceFromBlockfrost] ⚠️ Token not found in Blockfrost response. Expected asset unit: ${assetUnit}`)
    } else {
      console.warn(`[getTokenBalanceFromBlockfrost] ⚠️ No amounts array in Blockfrost response`)
    }

    return "0"
  } catch (error: any) {
    console.error(`[getTokenBalanceFromBlockfrost] ❌ Error fetching token balance from Blockfrost:`, error?.message || error)
    return "0"
  }
}

/**
 * Parse UTXOs to get token balance
 * This is a simplified version - in production, you'd use lucid-cardano or cbor
 */
/**
 * Parse all tokens from UTXOs and return a map of all token balances
 * This helps identify what tokens are actually in the wallet
 */
async function parseAllTokensFromUtxos(
  utxos: Array<string | Uint8Array | number[]>
): Promise<Map<string, { policyId: string; assetName: string; quantity: bigint }>> {
  const tokenMap = new Map<string, { policyId: string; assetName: string; quantity: bigint }>()
  
  try {
    for (let i = 0; i < utxos.length; i++) {
      try {
        const utxoHex = utxoToHex(utxos[i])
        const utxoObj = C.TransactionUnspentOutput.from_bytes(fromHex(utxoHex))
        const output = utxoObj.output()
        const value = output.amount()
        const multiAsset = value.multiasset()
        
        if (!multiAsset) continue
        
        const policyKeys = multiAsset.keys()
        const policyCount = policyKeys.len()
        
        for (let j = 0; j < policyCount; j++) {
          const policyHash = policyKeys.get(j)
          // Convert Uint8Array to hex string (browser-compatible)
          const policyBytes = policyHash.to_bytes()
          const policyIdHex = Array.from(policyBytes, byte => byte.toString(16).padStart(2, '0')).join('')
          
          const assets = multiAsset.get(policyHash)
          if (!assets) continue
          
          const assetKeys = assets.keys()
          const assetCount = assetKeys.len()
          
          for (let k = 0; k < assetCount; k++) {
            const assetNameObj = assetKeys.get(k)
            // Convert Uint8Array to hex string (browser-compatible)
            const assetNameBytes = assetNameObj.name()
            const assetNameHex = Array.from(assetNameBytes, byte => byte.toString(16).padStart(2, '0')).join('')
            const quantity = BigInt(assets.get(assetNameObj)!.to_str())
            
            const tokenKey = `${policyIdHex}${assetNameHex}`
            const existing = tokenMap.get(tokenKey)
            
            if (existing) {
              tokenMap.set(tokenKey, {
                policyId: policyIdHex,
                assetName: assetNameHex,
                quantity: existing.quantity + quantity
              })
            } else {
              tokenMap.set(tokenKey, {
                policyId: policyIdHex,
                assetName: assetNameHex,
                quantity
              })
            }
          }
        }
      } catch (err) {
        // Skip UTXO parsing errors
        continue
      }
    }
  } catch (error) {
    console.error(`[parseAllTokensFromUtxos] Error:`, error)
  }
  
  return tokenMap
}

async function parseTokenBalanceFromUtxos(
  utxos: Array<string | Uint8Array | number[]>,
  policyId: string,
  assetName: string,
  decimals: number
): Promise<string | null> {
  try {
    if (!utxos || utxos.length === 0) {
      console.log(`[parseTokenBalance] No UTXOs provided for policyId: ${policyId}, assetName: ${assetName}`)
      return "0.000000"
    }

    if (!policyId) {
      console.warn(`[parseTokenBalance] Missing policyId`)
      return null
    }
    
    // Asset name can be empty for policy-only tokens

    console.log(`[parseTokenBalance] Parsing balance for policyId: ${policyId} (length: ${policyId.length}), assetName: ${assetName || '(empty)'} (length: ${assetName?.length || 0}), UTXOs count: ${utxos.length}`)

    // NEW APPROACH: Parse all tokens first, then match
    // This helps identify the correct policy ID format
    console.log(`[parseTokenBalance] 🔍 Parsing all tokens from UTXOs to find matches...`)
    const allTokens = await parseAllTokensFromUtxos(utxos)
    console.log(`[parseTokenBalance] 📊 Found ${allTokens.size} unique tokens in UTXOs`)
    
    // Try to find matching token with different policy ID formats
    const sanitizedPolicyId = sanitizeHex(policyId)
    const sanitizedAssetName = assetName ? sanitizeHex(assetName) : ''
    
    // Try exact match first
    const exactKey = `${sanitizedPolicyId}${sanitizedAssetName}`
    const exactMatch = allTokens.get(exactKey)
    if (exactMatch) {
      const balance = formatUnits(exactMatch.quantity, decimals)
      console.log(`[parseTokenBalance] ✅ Found exact match! Balance: ${balance}`)
      return balance
    }
    
    // Try matching by policy ID prefix (in case of length variations)
    for (const [tokenKey, tokenInfo] of allTokens.entries()) {
      // Check if policy ID matches (allow for length variations)
      if (tokenInfo.policyId === sanitizedPolicyId || 
          tokenInfo.policyId.startsWith(sanitizedPolicyId) ||
          sanitizedPolicyId.startsWith(tokenInfo.policyId)) {
        // Check asset name match
        if (sanitizedAssetName === '' || tokenInfo.assetName === sanitizedAssetName || 
            tokenInfo.assetName.startsWith(sanitizedAssetName) ||
            sanitizedAssetName.startsWith(tokenInfo.assetName)) {
          const balance = formatUnits(tokenInfo.quantity, decimals)
          console.log(`[parseTokenBalance] ✅ Found match by prefix! PolicyId: ${tokenInfo.policyId.substring(0, 20)}..., AssetName: ${tokenInfo.assetName}, Balance: ${balance}`)
          return balance
        }
      }
    }
    
    // Log all tokens found for debugging
    if (allTokens.size > 0) {
      console.log(`[parseTokenBalance] 🔍 All tokens found in wallet (first 10):`)
      let count = 0
      for (const [tokenKey, tokenInfo] of allTokens.entries()) {
        if (count++ >= 10) break
        console.log(`[parseTokenBalance]   Token ${count}: policyId=${tokenInfo.policyId.substring(0, 20)}... (length: ${tokenInfo.policyId.length}), assetName=${tokenInfo.assetName} (length: ${tokenInfo.assetName.length}), quantity=${tokenInfo.quantity}`)
      }
    }

    // Fallback to original parsing method
    console.log(`[parseTokenBalance] 🔄 Falling back to original parsing method...`)
    const policyHash = C.ScriptHash.from_bytes(fromHex(sanitizedPolicyId))
    
    // Handle empty asset name (policy ID only tokens)
    let assetNameObj: C.AssetName | null = null
    if (assetName && assetName.length > 0) {
      assetNameObj = hexToAssetName(sanitizeHex(assetName))
      if (!assetNameObj) {
        console.warn(`[parseTokenBalance] Failed to create assetName object from: ${assetName}`)
        return null
      }
    } else {
      // For tokens with empty asset name, create empty AssetName
      assetNameObj = C.AssetName.from_bytes(new Uint8Array(0))
      console.log(`[parseTokenBalance] Using empty asset name for policy-only token`)
    }

    let totalBalance = BigInt(0)
    let matchedUtxos = 0

    // Parse each UTXO
    for (let i = 0; i < utxos.length; i++) {
      const utxo = utxos[i]
      try {
        const utxoHex = utxoToHex(utxo)
        const utxoObj = C.TransactionUnspentOutput.from_bytes(fromHex(utxoHex))
        const output = utxoObj.output()
        const value = output.amount()
        const multiAsset = value.multiasset()
        
        if (!multiAsset) {
          // This UTXO has no multiasset (only ADA), skip
          continue
        }

        // Try to get assets for this policy
        const assets = multiAsset.get(policyHash)
        if (!assets) {
          // This UTXO doesn't have tokens from this policy, skip
          continue
        }

        // Try to get the specific asset
        const quantity = assets.get(assetNameObj)
        if (!quantity) {
          // This UTXO doesn't have this specific asset, skip
          continue
        }

        const qty = BigInt(quantity.to_str())
        totalBalance += qty
        matchedUtxos++
        console.log(`[parseTokenBalance] ✅ Found token in UTXO #${i}: ${qty.toString()} (policyId: ${policyId.substring(0, 16)}..., assetName: ${assetName || 'empty'})`)
      } catch (innerError: any) {
        // Log error for debugging but continue - not all UTXOs will have this token
        if (i < 3) { // Only log first 3 errors to avoid spam
          console.warn(`[parseTokenBalance] ⚠️ Error parsing UTXO #${i}:`, innerError?.message || innerError)
        }
        continue
      }
    }
    
    // Debug: List all tokens found in UTXOs (first 3 UTXOs only to avoid spam)
    if (matchedUtxos === 0 && utxos.length > 0) {
      console.log(`[parseTokenBalance] 🔍 Debug: Listing tokens in first 3 UTXOs to help diagnose...`)
      console.log(`[parseTokenBalance] 🔍 Looking for policyId: ${policyId.substring(0, 40)}...`)
      console.log(`[parseTokenBalance] 🔍 Looking for assetName: ${assetName || '(empty)'}`)
      
      for (let i = 0; i < Math.min(3, utxos.length); i++) {
        try {
          const utxoHex = utxoToHex(utxos[i])
          const utxoObj = C.TransactionUnspentOutput.from_bytes(fromHex(utxoHex))
          const output = utxoObj.output()
          const value = output.amount()
          const multiAsset = value.multiasset()
          
          if (multiAsset) {
            // Iterate through policies in multiasset
            const policies: string[] = []
            const policyKeys = multiAsset.keys()
            const policyCount = policyKeys.len()
            
            console.log(`[parseTokenBalance]   UTXO #${i}: Found ${policyCount} policy(ies)`)
            
            // Try to get the policy we're looking for
            const searchedPolicyHash = C.ScriptHash.from_bytes(fromHex(sanitizeHex(policyId)))
            const assets = multiAsset.get(searchedPolicyHash)
            
            if (assets) {
              console.log(`[parseTokenBalance]   UTXO #${i}: ✅ Found matching policy!`)
              // Try to get the asset
              const quantity = assets.get(assetNameObj)
              if (quantity) {
                console.log(`[parseTokenBalance]   UTXO #${i}: ✅✅ Found matching asset! Quantity: ${quantity.to_str()}`)
              } else {
                console.log(`[parseTokenBalance]   UTXO #${i}: ⚠️ Policy found but asset name doesn't match`)
              }
            } else {
              console.log(`[parseTokenBalance]   UTXO #${i}: ⚠️ Policy not found in this UTXO`)
            }
          } else {
            console.log(`[parseTokenBalance]   UTXO #${i}: No multiasset (ADA only)`)
          }
        } catch (err: any) {
          console.warn(`[parseTokenBalance]   UTXO #${i}: Error reading UTXO:`, err?.message || err)
        }
      }
    }
    
    // Debug: Log policy hash and asset name being searched
    console.log(`[parseTokenBalance] 🔍 Searched for policyId: ${policyId} (length: ${policyId.length}), assetName: ${assetName || '(empty)'} (length: ${assetName?.length || 0}), checked ${utxos.length} UTXOs, matched ${matchedUtxos}`)

    if (matchedUtxos === 0) {
      console.warn(`[parseTokenBalance] ⚠️ No matching tokens found in UTXOs for policyId: ${policyId} (length: ${policyId.length}), assetName: ${assetName || '(empty)'} (length: ${assetName?.length || 0})`)
      console.warn(`[parseTokenBalance] 💡 This could mean:`)
      console.warn(`[parseTokenBalance]    1. Token not in wallet`)
      console.warn(`[parseTokenBalance]    2. Policy ID or asset name incorrect`)
      console.warn(`[parseTokenBalance]    3. UTXO format not supported`)
      console.warn(`[parseTokenBalance]    4. Policy ID length mismatch (expected 56, 54, 52, or 50 chars, got ${policyId.length})`)
      
      // Try to list all tokens in UTXOs to help debug
      console.log(`[parseTokenBalance] 🔍 Listing all unique policy IDs found in UTXOs...`)
      const uniquePolicyIds = new Set<string>()
      for (let i = 0; i < Math.min(10, utxos.length); i++) {
        try {
          const utxoHex = utxoToHex(utxos[i])
          const utxoObj = C.TransactionUnspentOutput.from_bytes(fromHex(utxoHex))
          const output = utxoObj.output()
          const value = output.amount()
          const multiAsset = value.multiasset()
          
          if (multiAsset) {
            const policyKeys = multiAsset.keys()
            const policyCount = policyKeys.len()
            for (let j = 0; j < policyCount; j++) {
              const policyHash = policyKeys.get(j)
              // Convert Uint8Array to hex string (browser-compatible)
              const policyBytes = policyHash.to_bytes()
              const policyIdHex = Array.from(policyBytes, byte => byte.toString(16).padStart(2, '0')).join('')
              uniquePolicyIds.add(policyIdHex)
            }
          }
        } catch (err) {
          // Skip errors
        }
      }
      console.log(`[parseTokenBalance] 🔍 Found ${uniquePolicyIds.size} unique policy IDs in first 10 UTXOs:`)
      Array.from(uniquePolicyIds).slice(0, 5).forEach((pid, idx) => {
        console.log(`[parseTokenBalance]   Policy ID ${idx + 1}: ${pid} (length: ${pid.length})`)
      })
      
      return "0.000000"
    }

    const formatted = formatUnits(totalBalance, decimals)
    console.log(`[parseTokenBalance] Total balance: ${formatted} (${totalBalance.toString()} raw, matched ${matchedUtxos} UTXOs)`)
    return formatted
  } catch (error) {
    console.error(`[parseTokenBalance] Error parsing UTXOs for policyId: ${policyId}, assetName: ${assetName}:`, error)
    return null
  }
}

/**
 * Get token balance from wallet
 * Tries multiple methods:
 * 1. ADA balance from wallet API (for ADA/lovelace)
 * 2. Blockfrost API (for other tokens)
 */
export async function getTokenBalance(
  api: CIP30API,
  address: string | null,
  token: Token
): Promise<string> {
  if (!api || !address) {
    console.warn(`[getTokenBalance] Missing API or address for token ${token.symbol}`)
    return "0"
  }

  // Handle ADA (lovelace) specially - get directly from wallet
  if (token.address === "lovelace" || token.symbol === "ADA") {
    console.log(`[getTokenBalance] Fetching ADA balance for ${token.symbol}`)
    return await getAdaBalance(api, address)
  }

  // For other tokens, parse token address to get policy ID and asset name
  console.log(`[getTokenBalance] Parsing token address for ${token.symbol}: ${token.address}`)
  const tokenInfo = parseTokenAddress(token.address)
  if (!tokenInfo) {
    console.warn(`[getTokenBalance] ❌ Invalid token address format for ${token.symbol}: ${token.address}`)
    return "0"
  }

  const { policyId, assetName } = tokenInfo
  console.log(`[getTokenBalance] ✅ Parsed token ${token.symbol}: policyId=${policyId.substring(0, 20)}..., assetName=${assetName || '(empty)'}, address length=${token.address.length}`)

  try {
    // ALWAYS attempt to parse balances directly from UTXOs first (most reliable)
    if (typeof api.getUtxos === "function") {
      try {
        console.log(`[getTokenBalance] 🔄 Fetching UTXOs from wallet for ${token.symbol}...`)
        const utxos = await api.getUtxos()
        console.log(`[getTokenBalance] 📦 Got ${utxos?.length || 0} UTXOs from wallet for ${token.symbol}`)
        
        if (utxos && utxos.length > 0) {
          console.log(`[getTokenBalance] 🔍 Attempting to parse balance from UTXOs for ${token.symbol} (policyId: ${policyId.substring(0, 20)}..., assetName: ${assetName || '(empty)'})...`)
          
          const parsed = await parseTokenBalanceFromUtxos(
            utxos,
            policyId,
            assetName,
            token.decimals
          )
          
          if (parsed !== null && parsed !== "0.000000" && parseFloat(parsed) > 0) {
            console.log(`[getTokenBalance] ✅ Successfully parsed balance for ${token.symbol} from UTXOs: ${parsed}`)
            return parsed
          }
          
          console.log(`[getTokenBalance] ⚠️ Parsed balance from UTXOs was ${parsed} for ${token.symbol}, will try Blockfrost fallback`)
        } else {
          console.warn(`[getTokenBalance] ⚠️ No UTXOs found for ${token.symbol}`)
        }
      } catch (utxoError: any) {
        console.error(`[getTokenBalance] ❌ Error parsing token balance from UTXOs for ${token.symbol}:`, utxoError?.message || utxoError)
        console.error(`[getTokenBalance] Error stack:`, utxoError?.stack)
        // Continue to Blockfrost fallback
      }
    } else {
      console.warn(`[getTokenBalance] ⚠️ Wallet API does not support getUtxos() for ${token.symbol}`)
    }

    // Try alternative APIs if UTXO parsing failed or returned 0
    if (policyId && assetName) {
      // Method 1: Try our proxy API route (avoids CORS, tries all sources)
      console.log(`[getTokenBalance] 🔄 Trying proxy API route for ${token.symbol}...`)
      try {
        const apiUrl = `/api/cardano/balance?address=${encodeURIComponent(address)}&policyId=${encodeURIComponent(policyId)}&assetName=${encodeURIComponent(assetName || '')}&decimals=${token.decimals}&source=all`
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: { 'Accept': 'application/json' },
          signal: AbortSignal.timeout(15000)
        })
        
        if (response.ok) {
          const data = await response.json()
          if (data.balance && data.balance !== "0" && parseFloat(data.balance) > 0) {
            console.log(`[getTokenBalance] ✅ Proxy API returned balance for ${token.symbol}: ${data.balance} (source: ${data.source})`)
            return data.balance
          }
        }
      } catch (error: any) {
        console.warn(`[getTokenBalance] Proxy API failed for ${token.symbol}:`, error?.message || error)
      }
      
      // Method 2: Try CardanoScan API directly (free, no API key required)
      console.log(`[getTokenBalance] 🔄 Trying CardanoScan API directly for ${token.symbol}...`)
      try {
        const cardanoScanBalance = await getTokenBalanceFromCardanoScan(
          address,
          policyId,
          assetName,
          token.decimals
        )
        if (cardanoScanBalance !== "0" && parseFloat(cardanoScanBalance) > 0) {
          console.log(`[getTokenBalance] ✅ CardanoScan returned balance for ${token.symbol}: ${cardanoScanBalance}`)
          return cardanoScanBalance
        }
      } catch (error: any) {
        console.warn(`[getTokenBalance] CardanoScan API failed for ${token.symbol}:`, error?.message || error)
      }
      
      // Method 3: Try Blockfrost API (requires API key)
      console.log(`[getTokenBalance] 🔄 Trying Blockfrost API fallback for ${token.symbol}...`)
      try {
        const blockfrostBalance = await getTokenBalanceFromBlockfrost(
          address,
          policyId,
          assetName,
          token.decimals
        )
        if (blockfrostBalance !== "0" && parseFloat(blockfrostBalance) > 0) {
          console.log(`[getTokenBalance] ✅ Blockfrost returned balance for ${token.symbol}: ${blockfrostBalance}`)
          return blockfrostBalance
        }
      } catch (error: any) {
        console.warn(`[getTokenBalance] Blockfrost API failed for ${token.symbol}:`, error?.message || error)
      }
      
      // Method 4: Try Cexplorer API (free alternative)
      console.log(`[getTokenBalance] 🔄 Trying Cexplorer API for ${token.symbol}...`)
      try {
        const cexplorerBalance = await getTokenBalanceFromCexplorer(
          address,
          policyId,
          assetName,
          token.decimals
        )
        if (cexplorerBalance !== "0" && parseFloat(cexplorerBalance) > 0) {
          console.log(`[getTokenBalance] ✅ Cexplorer returned balance for ${token.symbol}: ${cexplorerBalance}`)
          return cexplorerBalance
        }
      } catch (error: any) {
        console.warn(`[getTokenBalance] Cexplorer API failed for ${token.symbol}:`, error?.message || error)
      }
    }

    console.warn(`[getTokenBalance] ⚠️ No valid policyId/assetName for ${token.symbol}, returning 0`)
    return "0"
  } catch (error: any) {
    console.error(`[getTokenBalance] ❌ Error fetching balance for ${token.symbol}:`, error?.message || error)
    console.error(`[getTokenBalance] Error stack:`, error?.stack)
    return "0"
  }
}

/**
 * Get balances for multiple tokens
 */
export async function getTokenBalances(
  api: CIP30API,
  address: string | null,
  tokens: Token[]
): Promise<Record<string, string>> {
  const balances: Record<string, string> = {}

  console.log(`[getTokenBalances] Fetching balances for ${tokens.length} tokens`)

  // Fetch balances in parallel (with rate limiting consideration)
  const balancePromises = tokens.map(async (token) => {
    try {
      console.log(`[getTokenBalances] Fetching balance for ${token.symbol} (address: ${token.address.substring(0, 20)}...)`)
      const balance = await getTokenBalance(api, address, token)
      console.log(`[getTokenBalances] ✅ ${token.symbol}: ${balance}`)
      return { symbol: token.symbol, balance }
    } catch (error) {
      console.error(`[getTokenBalances] ❌ Error fetching balance for ${token.symbol}:`, error)
      return { symbol: token.symbol, balance: "0.00" }
    }
  })

  const results = await Promise.all(balancePromises)

  results.forEach(({ symbol, balance }) => {
    balances[symbol] = balance
    console.log(`[getTokenBalances] Stored balance for ${symbol}: ${balance}`)
  })

  console.log(`[getTokenBalances] ✅ Completed fetching all balances. Total: ${Object.keys(balances).length} tokens`)
  return balances
}

async function getAdaBalanceFromUtxos(api: CIP30API): Promise<string | null> {
  if (typeof api.getUtxos !== "function") return null

  try {
    const utxos = await api.getUtxos()
    if (!utxos || utxos.length === 0) return "0.000000"

    let total = BigInt(0)
    for (const utxo of utxos) {
      try {
        const utxoObj = C.TransactionUnspentOutput.from_bytes(fromHex(utxoToHex(utxo)))
        const output = utxoObj.output()
        const value = output.amount()
        total += BigInt(value.coin().to_str())
      } catch (error) {
        console.warn("Failed to parse UTXO for ADA balance:", error)
        continue
      }
    }

    return formatUnits(total, 6)
  } catch (error) {
    console.warn("Failed to fetch ADA balance from UTXOs:", error)
    return null
  }
}

