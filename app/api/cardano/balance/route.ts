import { NextRequest, NextResponse } from 'next/server'

// Cache for balance API responses (2 minutes)
const cache = new Map<string, { data: any; timestamp: number }>()
const CACHE_DURATION = 2 * 60 * 1000 // 2 minutes

/**
 * Proxy API route for fetching Cardano token balances from external APIs
 * This avoids CORS issues and provides a single endpoint for balance queries
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const address = searchParams.get('address')
    const policyId = searchParams.get('policyId')
    const assetName = searchParams.get('assetName')
    const decimals = searchParams.get('decimals') || '6'
    const source = searchParams.get('source') || 'cardanoscan' // cardanoscan, blockfrost, cexplorer

    if (!address || !policyId) {
      return NextResponse.json(
        { error: 'Missing required parameters: address and policyId' },
        { status: 400 }
      )
    }

    // Create cache key
    const cacheKey = `${address}-${policyId}-${assetName || ''}-${source}`

    // Check cache
    const cached = cache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log(`[Balance API] Cache hit for: ${cacheKey}`)
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=240',
          'X-Cache': 'HIT'
        }
      })
    }

    let balance = "0"
    let error: string | null = null

    // Try different API sources
    if (source === 'cardanoscan' || source === 'all') {
      try {
        balance = await fetchFromCardanoScan(address, policyId, assetName || '', parseInt(decimals))
        if (balance !== "0" && parseFloat(balance) > 0) {
          const result = { balance, source: 'cardanoscan' }
          cache.set(cacheKey, { data: result, timestamp: Date.now() })
          return NextResponse.json(result, {
            headers: {
              'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=240',
              'X-Cache': 'MISS'
            }
          })
        }
      } catch (err: any) {
        error = err.message || 'CardanoScan API failed'
        console.warn(`[Balance API] CardanoScan failed:`, error)
      }
    }

    if (source === 'blockfrost' || (source === 'all' && balance === "0")) {
      try {
        const apiKey = process.env.NEXT_PUBLIC_BLOCKFROST_API_KEY
        if (apiKey) {
          balance = await fetchFromBlockfrost(address, policyId, assetName || '', parseInt(decimals), apiKey)
          if (balance !== "0" && parseFloat(balance) > 0) {
            const result = { balance, source: 'blockfrost' }
            cache.set(cacheKey, { data: result, timestamp: Date.now() })
            return NextResponse.json(result, {
              headers: {
                'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=240',
                'X-Cache': 'MISS'
              }
            })
          }
        }
      } catch (err: any) {
        error = err.message || 'Blockfrost API failed'
        console.warn(`[Balance API] Blockfrost failed:`, error)
      }
    }

    if (source === 'cexplorer' || (source === 'all' && balance === "0")) {
      try {
        balance = await fetchFromCexplorer(address, policyId, assetName || '', parseInt(decimals))
        if (balance !== "0" && parseFloat(balance) > 0) {
          const result = { balance, source: 'cexplorer' }
          cache.set(cacheKey, { data: result, timestamp: Date.now() })
          return NextResponse.json(result, {
            headers: {
              'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=240',
              'X-Cache': 'MISS'
            }
          })
        }
      } catch (err: any) {
        error = err.message || 'Cexplorer API failed'
        console.warn(`[Balance API] Cexplorer failed:`, error)
      }
    }

    // Return 0 if all methods failed
    const result = { balance: "0", source: 'none', error: error || 'All APIs failed' }
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        'X-Cache': 'MISS'
      }
    })
  } catch (error: any) {
    console.error('[Balance API] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch token balance' },
      { status: 500 }
    )
  }
}

async function fetchFromCardanoScan(
  address: string,
  policyId: string,
  assetName: string,
  decimals: number
): Promise<string> {
  // CardanoScan API - try multiple endpoints
  const endpoints = [
    `https://api.cardanoscan.io/api/v1/addresses/${address}`,
    `https://cardanoscan.io/api/address/${address}`,
  ]

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000)
      })

      if (response.ok) {
        const data = await response.json()
        const assetUnit = sanitizeHex(policyId) + (assetName ? sanitizeHex(assetName) : '')

        // Try different response formats
        if (data.tokens && Array.isArray(data.tokens)) {
          for (const token of data.tokens) {
            if (token.unit === assetUnit || token.fingerprint) {
              const quantity = BigInt(token.quantity || token.amount || 0)
              return (Number(quantity) / Math.pow(10, decimals)).toFixed(6)
            }
          }
        }

        if (data.amount && Array.isArray(data.amount)) {
          for (const amount of data.amount) {
            if (amount.unit === assetUnit) {
              const quantity = BigInt(amount.quantity || 0)
              return (Number(quantity) / Math.pow(10, decimals)).toFixed(6)
            }
          }
        }
      }
    } catch (err) {
      continue // Try next endpoint
    }
  }

  return "0"
}

async function fetchFromBlockfrost(
  address: string,
  policyId: string,
  assetName: string,
  decimals: number,
  apiKey: string
): Promise<string> {
  const url = `https://cardano-mainnet.blockfrost.io/api/v0/addresses/${address}`
  const response = await fetch(url, {
    headers: { 'project_id': apiKey },
    signal: AbortSignal.timeout(10000)
  })

  if (!response.ok) return "0"

  const data = await response.json()
  const assetUnit = sanitizeHex(policyId) + (assetName ? sanitizeHex(assetName) : '')

  if (data.amount && Array.isArray(data.amount)) {
    for (const amount of data.amount) {
      if (amount.unit === assetUnit) {
        const quantity = BigInt(amount.quantity)
        return (Number(quantity) / Math.pow(10, decimals)).toFixed(6)
      }
    }
  }

  return "0"
}

async function fetchFromCexplorer(
  address: string,
  policyId: string,
  assetName: string,
  decimals: number
): Promise<string> {
  const url = `https://api.cexplorer.io/api/address/${address}/balance`
  const response = await fetch(url, {
    headers: { 'Accept': 'application/json' },
    signal: AbortSignal.timeout(10000)
  })

  if (!response.ok) return "0"

  const data = await response.json()
  const assetUnit = sanitizeHex(policyId) + (assetName ? sanitizeHex(assetName) : '')

  if (data.balance && Array.isArray(data.balance)) {
    for (const asset of data.balance) {
      if (asset.unit === assetUnit || asset.policy_id === policyId) {
        const quantity = BigInt(asset.quantity || asset.amount || 0)
        return (Number(quantity) / Math.pow(10, decimals)).toFixed(6)
      }
    }
  }

  return "0"
}

function sanitizeHex(hex: string): string {
  if (!hex) return hex
  return hex.length % 2 === 0 ? hex : `0${hex}`
}


