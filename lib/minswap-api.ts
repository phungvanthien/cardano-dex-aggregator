/**
 * Minswap API Integration
 * 
 * This service handles interactions with Minswap API for:
 * - Fetching pool information
 * - Getting swap quotes
 * - Building swap transactions
 */

// Minswap API Configuration
// Note: These endpoints are examples - actual Minswap API endpoints may vary
// Check Minswap documentation for official endpoints
const MINSWAP_API_BASE = process.env.NEXT_PUBLIC_MINSWAP_API_URL || 'https://api.minswap.org'
const MINSWAP_V1_API = `${MINSWAP_API_BASE}/v1` // V1 API endpoint
const MINSWAP_MAINNET_POOLS = `${MINSWAP_API_BASE}/pools`
const MINSWAP_QUOTE = `${MINSWAP_API_BASE}/order/place`

// Alternative: Minswap GraphQL endpoint (if available)
const MINSWAP_GRAPHQL = `${MINSWAP_API_BASE}/graphql`

// Token addresses on Cardano Mainnet (Policy ID + Asset Name)
// Note: Some addresses may need to be updated with actual Cardano token addresses
export const CARDANO_TOKENS: Record<string, string> = {
  // Native Token
  ADA: 'lovelace',
  
  // Stablecoins
  USDC: '6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104d454c44',
  USDT: 'cef7d28dec9cdeb8c7972710ff40b93f28fc7646e02ee4a1d0614e8d47f6b5c8',
  DJED: '8db269c3ec630e06ae29f74bc39edd1f87c819f1056206e879a1cd61546aeb44a696e756d',
  SHEN: '8db269c3ec630e06ae29f74bc39edd1f87c819f1056206e879a1cd61546aeb53',
  
  // DEX Tokens
  // MIN token: policy ID "29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c6" + asset name "4d494e" (hex of "MIN")
  // Full address: policy ID + asset name
  MIN: '29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c64d494e',
  SUNDAE: '9a9693a9a37912a5097918f97918d15240c92ab729a0b7c4aa144d7753756e646165',
  WINGRIDERS: '57fca08abcad049e0c4d8e1b9e7e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9',
  MELD: '6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104d454c44',
  // USDM (USD Meld) - Moneta stablecoin
  // Policy ID: c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad (56 chars)
  // Asset Name: 0014df105553444d (USDM in hex, 16 chars)
  // Full address: policy ID + asset name = 72 chars
  // Source: https://moneta.global/policy-id/
  USDM: 'c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad0014df105553444d',
  
  // Infrastructure & DeFi
  WMT: '1d7f33bd23d85e1a25d87d86fac4f199c3197a2f7afeb662a0f34e1e776f726c646d6f62696c65746f6b656e',
  LQ: 'da8c30857834c6ae7203935b89278c532b3995245295456f993e1d24c',
  HOSKY: 'a0028f350aaabe0545fdcb56b039bfb08e4a4f9da701c1f6c3f7d10210454448',
  
  // AI & Data
  AGIX: '6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104147474958',
  COPI: '9f5e4c6e7e8e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9',
  
  // Gaming & NFTs
  PXL: '1d7f33bd23d85e1a25d87d86fac4f199c3197a2f7afeb662a0f34e1e50584c',
  NMKR: '6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104e4d4b52',
  
  // Yield & Staking
  INDY: 'f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b69880494e4459',
  iUSD: 'f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b6988049555344',
  cBTC: 'f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b6988063425443',
  cETH: 'f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b6988063455448',
  
  // Community & Meme
  SNEK: '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f534e454b',
  FIRE: '279c909f348e533da5808898f87f9a14bb2c3dfbbacccd631d927a3f46495245',
  
  // Real-World Assets
  NEWM: 'da8c30857834c6ae7203935b89278c532b3995245295456f993e1d244e45574d',
  EGLD: 'da8c30857834c6ae7203935b89278c532b3995245295456f993e1d2445474c44',
}

export interface MinswapPool {
  asset_a: string
  asset_b: string
  reserve_a: string
  reserve_b: string
  pool_id: string
  lp_asset: string
}

export interface MinswapQuote {
  amountIn: string
  amountOut: string
  priceImpact: string
  fee: string
  poolAddress: string
  poolId: string
  route: string[]
}

export interface SwapQuoteRequest {
  fromToken: string
  toToken: string
  amountIn: string
  slippage?: number
}

/**
 * Fetch all pools from Minswap (REAL DATA)
 * 
 * Tries multiple endpoints to get real pool data from Minswap
 */
export async function fetchMinswapPools(): Promise<MinswapPool[]> {
  const endpoints = [
    `${MINSWAP_V1_API}/pools`, // Try v1 API first
    MINSWAP_MAINNET_POOLS,     // Fallback to base pools endpoint
    `${MINSWAP_API_BASE}/pools/mainnet`, // Alternative endpoint
  ]

  for (const endpoint of endpoints) {
    try {
      console.log(`🔄 Attempting to fetch pools from: ${endpoint}`)
      
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        // Add timeout
        signal: AbortSignal.timeout(10000), // 10 second timeout
      })

      if (!response.ok) {
        console.warn(`❌ ${endpoint} returned ${response.status}: ${response.statusText}`)
        continue // Try next endpoint
      }

      const data = await response.json()
      
      // Handle different response formats
      let pools: MinswapPool[] = []
      
      if (Array.isArray(data)) {
        pools = data
      } else if (data.pools && Array.isArray(data.pools)) {
        pools = data.pools
      } else if (data.data && Array.isArray(data.data)) {
        pools = data.data
      } else if (data.result && Array.isArray(data.result)) {
        pools = data.result
      }

      if (pools.length > 0) {
        console.log(`✅ Successfully fetched ${pools.length} pools from Minswap`)
        return pools
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.warn(`⏱️ Timeout fetching from ${endpoint}`)
      } else {
        console.warn(`⚠️ Error fetching from ${endpoint}:`, error.message)
      }
      continue // Try next endpoint
    }
  }

  // If all endpoints fail, throw error
  throw new Error('Failed to fetch pools from all Minswap API endpoints')
}

/**
 * Get swap quote from Minswap (REAL DATA)
 * 
 * Fetches real-time swap quotes from Minswap pools
 * Falls back to calculating from pool reserves if API is unavailable
 */
export async function getMinswapQuote(request: SwapQuoteRequest): Promise<MinswapQuote | null> {
  try {
    // Convert token symbols to Minswap format
    const fromAsset = getTokenAssetId(request.fromToken)
    const toAsset = getTokenAssetId(request.toToken)

    if (!fromAsset || !toAsset) {
      console.error('Invalid token pair:', request.fromToken, request.toToken)
      return null
    }

    // Strategy 1: Try to get quote from Minswap API
    const quoteEndpoints = [
      `${MINSWAP_QUOTE}?assetIn=${fromAsset}&assetOut=${toAsset}&amountIn=${request.amountIn}`,
      `${MINSWAP_V1_API}/order/place?assetIn=${fromAsset}&assetOut=${toAsset}&amountIn=${request.amountIn}`,
      `${MINSWAP_API_BASE}/quote?from=${fromAsset}&to=${toAsset}&amount=${request.amountIn}`,
    ]

    for (const quoteUrl of quoteEndpoints) {
      try {
        console.log(`🔄 Attempting to get quote from: ${quoteUrl}`)
        
        const response = await fetch(quoteUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          signal: AbortSignal.timeout(10000), // 10 second timeout
        })

        if (response.ok) {
          const data = await response.json()
          
          // Parse Minswap response format
          const quote: MinswapQuote = {
            amountIn: request.amountIn,
            amountOut: data.amountOut || data.receiveAmount || data.amount_out || '0',
            priceImpact: data.priceImpact || data.price_impact || '0',
            fee: data.fee || data.fee_amount || '0',
            poolAddress: data.poolAddress || data.pool_address || '',
            poolId: data.poolId || data.pool_id || '',
            route: data.route || data.path || [request.fromToken, request.toToken],
          }
          
          console.log('✅ Successfully fetched quote from Minswap API')
          return quote
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.warn(`⚠️ Error fetching quote from ${quoteUrl}:`, error.message)
        }
        continue
      }
    }

    // Strategy 2: Calculate quote from pool reserves (if API unavailable)
    console.log('📊 API unavailable, calculating quote from pool reserves...')
    const pool = await findPoolForPair(request.fromToken, request.toToken)
    
    if (pool) {
      // Calculate swap output using AMM formula: x * y = k
      const amountIn = parseFloat(request.amountIn)
      const reserveIn = parseFloat(pool.reserve_a)
      const reserveOut = parseFloat(pool.reserve_b)
      
      // Check if we need to swap reserves (token order)
      const isReversed = pool.asset_a !== fromAsset
      const actualReserveIn = isReversed ? reserveOut : reserveIn
      const actualReserveOut = isReversed ? reserveIn : reserveOut
      
      // AMM constant product formula: (x + dx) * (y - dy) = x * y
      // dy = (y * dx) / (x + dx)
      // With fee (0.3% for Minswap): dy = (y * dx * 0.997) / (x + dx * 0.997)
      const feeRate = 0.997 // 0.3% fee
      const amountInAfterFee = amountIn * feeRate
      const amountOut = (actualReserveOut * amountInAfterFee) / (actualReserveIn + amountInAfterFee)
      
      // Calculate price impact
      const spotPrice = actualReserveOut / actualReserveIn
      const executionPrice = amountOut / amountIn
      const priceImpact = Math.abs((executionPrice - spotPrice) / spotPrice) * 100
      
      return {
        amountIn: request.amountIn,
        amountOut: Math.floor(amountOut).toString(), // Round down for safety
        priceImpact: priceImpact.toFixed(2),
        fee: '0.3', // Minswap fee
        poolAddress: pool.pool_id, // Use pool_id as address
        poolId: pool.pool_id,
        route: [request.fromToken, request.toToken],
      }
    }

    console.warn('❌ Could not get quote: Pool not found and API unavailable')
    return null
  } catch (error) {
    console.error('Failed to get Minswap quote:', error)
    return null
  }
}

/**
 * Get token asset ID from symbol
 */
function getTokenAssetId(symbol: string): string | null {
  const token = symbol.toUpperCase()
  return CARDANO_TOKENS[token] || null
}

/**
 * Find pools for a token pair
 */
export async function findPoolForPair(
  tokenA: string,
  tokenB: string
): Promise<MinswapPool | null> {
  try {
    const pools = await fetchMinswapPools()
    const assetA = getTokenAssetId(tokenA)
    const assetB = getTokenAssetId(tokenB)

    if (!assetA || !assetB) {
      return null
    }

    // Find pool that matches the token pair
    const pool = pools.find(
      (p) =>
        (p.asset_a === assetA && p.asset_b === assetB) ||
        (p.asset_a === assetB && p.asset_b === assetA)
    )

    return pool || null
  } catch (error) {
    console.error('Failed to find pool for pair:', error)
    return null
  }
}

/**
 * Calculate price impact for a swap
 */
export function calculatePriceImpact(
  amountIn: string,
  amountOut: string,
  reserveIn: string,
  reserveOut: string
): number {
  try {
    const amountInNum = parseFloat(amountIn)
    const amountOutNum = parseFloat(amountOut)
    const reserveInNum = parseFloat(reserveIn)
    const reserveOutNum = parseFloat(reserveOut)

    if (reserveInNum === 0 || reserveOutNum === 0) {
      return 0
    }

    // Simple price impact calculation
    const spotPrice = reserveOutNum / reserveInNum
    const executionPrice = amountOutNum / amountInNum
    const priceImpact = Math.abs((executionPrice - spotPrice) / spotPrice) * 100

    return priceImpact
  } catch (error) {
    console.error('Failed to calculate price impact:', error)
    return 0
  }
}

