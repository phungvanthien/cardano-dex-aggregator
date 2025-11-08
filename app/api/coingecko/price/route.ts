import { NextRequest, NextResponse } from 'next/server'

// Cache for CoinGecko API responses (5 minutes)
const cache = new Map<string, { data: any; timestamp: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const ids = searchParams.get('ids') || ''
    const vsCurrencies = searchParams.get('vs_currencies') || 'usd'
    const include24hrChange = searchParams.get('include_24hr_change') || 'false'

    // Create cache key
    const cacheKey = `${ids}-${vsCurrencies}-${include24hrChange}`

    // Check cache
    const cached = cache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log(`[CoinGecko API] Cache hit for: ${cacheKey}`)
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
          'X-Cache': 'HIT'
        }
      })
    }

    // Build CoinGecko API URL
    const url = new URL('https://api.coingecko.com/api/v3/simple/price')
    url.searchParams.set('ids', ids)
    url.searchParams.set('vs_currencies', vsCurrencies)
    if (include24hrChange === 'true') {
      url.searchParams.set('include_24hr_change', 'true')
    }

    console.log(`[CoinGecko API] Fetching from: ${url.toString()}`)

    // Fetch from CoinGecko API
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Dexonic-Aggregator/1.0'
      },
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(10000) // 10 seconds
    })

    if (!response.ok) {
      console.error(`[CoinGecko API] Error: ${response.status} ${response.statusText}`)
      
      // Return cached data if available, even if expired
      if (cached) {
        console.log(`[CoinGecko API] Returning stale cache due to API error`)
        return NextResponse.json(cached.data, {
          headers: {
            'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
            'X-Cache': 'STALE',
            'X-Error': response.status.toString()
          }
        })
      }

      // Return error response
      return NextResponse.json(
        { error: `CoinGecko API error: ${response.status}` },
        { status: response.status }
      )
    }

    const data = await response.json()

    // Store in cache
    cache.set(cacheKey, { data, timestamp: Date.now() })
    console.log(`[CoinGecko API] Cache updated for: ${cacheKey}`)

    // Clean old cache entries (keep only last 10)
    if (cache.size > 10) {
      const entries = Array.from(cache.entries())
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp)
      cache.clear()
      entries.slice(0, 10).forEach(([key, value]) => cache.set(key, value))
    }

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Cache': 'MISS'
      }
    })
  } catch (error: any) {
    console.error('[CoinGecko API] Error:', error)
    
    // Return error response
    return NextResponse.json(
      { error: error.message || 'Failed to fetch from CoinGecko API' },
      { status: 500 }
    )
  }
}

