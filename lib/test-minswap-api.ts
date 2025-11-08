/**
 * Test script to verify Minswap API endpoints
 * 
 * Run this to test if Minswap API is accessible and returning real data
 */

import { fetchMinswapPools, getMinswapQuote, findPoolForPair } from './minswap-api'

/**
 * Test fetching pools from Minswap
 */
export async function testFetchPools() {
  console.log('🧪 Testing Minswap Pools API...')
  
  try {
    const pools = await fetchMinswapPools()
    console.log(`✅ Success! Found ${pools.length} pools`)
    
    if (pools.length > 0) {
      console.log('📊 Sample pool:', pools[0])
      return true
    }
    
    return false
  } catch (error: any) {
    console.error('❌ Failed to fetch pools:', error.message)
    return false
  }
}

/**
 * Test getting a quote from Minswap
 */
export async function testGetQuote() {
  console.log('🧪 Testing Minswap Quote API...')
  
  try {
    // Test ADA to USDC swap
    const quote = await getMinswapQuote({
      fromToken: 'ADA',
      toToken: 'USDC',
      amountIn: '1000000000', // 1000 ADA (in lovelace)
      slippage: 1,
    })
    
    if (quote) {
      console.log('✅ Success! Got quote:', quote)
      return true
    }
    
    console.warn('⚠️ No quote returned')
    return false
  } catch (error: any) {
    console.error('❌ Failed to get quote:', error.message)
    return false
  }
}

/**
 * Test finding a pool for a token pair
 */
export async function testFindPool() {
  console.log('🧪 Testing Pool Finding...')
  
  try {
    const pool = await findPoolForPair('ADA', 'USDC')
    
    if (pool) {
      console.log('✅ Found pool:', pool)
      return true
    }
    
    console.warn('⚠️ Pool not found')
    return false
  } catch (error: any) {
    console.error('❌ Failed to find pool:', error.message)
    return false
  }
}

/**
 * Run all tests
 */
export async function runAllTests() {
  console.log('🚀 Running Minswap API Tests...\n')
  
  const results = {
    pools: await testFetchPools(),
    quote: await testGetQuote(),
    findPool: await testFindPool(),
  }
  
  console.log('\n📊 Test Results:')
  console.log(`  Pools API: ${results.pools ? '✅' : '❌'}`)
  console.log(`  Quote API: ${results.quote ? '✅' : '❌'}`)
  console.log(`  Find Pool: ${results.findPool ? '✅' : '❌'}`)
  
  const allPassed = Object.values(results).every(r => r === true)
  console.log(`\n${allPassed ? '✅ All tests passed!' : '⚠️ Some tests failed - using fallback/mock data'}`)
  
  return results
}


