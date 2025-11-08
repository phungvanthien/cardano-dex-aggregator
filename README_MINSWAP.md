# Minswap Integration Guide

## Overview

This document describes the Minswap API integration for the Dexonic Dex Aggregator.

## Minswap API Integration

### Setup

1. **Environment Variables**
   Add to your `.env.local`:
   ```env
   NEXT_PUBLIC_MINSWAP_API_URL=https://api.minswap.org
   ```

2. **API Endpoints**
   - Pools: `GET /pools`
   - Quotes: `GET /order/place?assetIn={asset}&assetOut={asset}&amountIn={amount}`
   - Note: Actual endpoints may vary - check Minswap documentation

### Usage

#### Fetching Quotes

```typescript
import { getMinswapQuote } from '@/lib/minswap-api'

const quote = await getMinswapQuote({
  fromToken: 'ADA',
  toToken: 'USDC',
  amountIn: '1000000', // in smallest unit (lovelace for ADA)
  slippage: 1, // 1%
})
```

#### Building Swap Transactions

```typescript
import { buildSwapTransaction } from '@/lib/cardano-transaction'

const tx = await buildSwapTransaction({
  fromToken: 'ADA',
  toToken: 'USDC',
  amountIn: '1000000',
  amountOutMin: '450000',
  recipientAddress: 'addr1...',
  slippage: 1,
  deadline: Math.floor(Date.now() / 1000) + 1200,
})
```

### Token Addresses

Cardano tokens are identified by Policy ID + Asset Name. Common tokens:

- **ADA**: `lovelace` (native token)
- **USDC**: `f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b69880`
- **MIN**: `29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c6`
- **WMT**: `1d7f33bd23d85e1a25d87d86fac4f199c3197a2f7afeb662a0f34e1e`

### Transaction Building with Lucid

The integration uses `lucid-cardano` for building Cardano transactions:

1. **Initialize Lucid**
   ```typescript
   import { Lucid } from 'lucid-cardano'
   
   const lucid = await Lucid.new(provider, 'Mainnet')
   ```

2. **Build Swap Transaction**
   ```typescript
   // Build transaction for Minswap swap
   const tx = await lucid
     .newTx()
     .payToAddress(recipient, { lovelace: amount })
     .complete()
   ```

### Error Handling

The integration includes automatic fallback to mock data if:
- Minswap API is unavailable
- Network errors occur
- Invalid token pairs are requested

### Next Steps

1. **Get Official Minswap API Documentation**
   - Contact Minswap team for official API endpoints
   - Verify token addresses and pool IDs
   - Understand fee structure

2. **Implement Full Transaction Building**
   - Complete Lucid integration
   - Handle UTXO selection
   - Implement proper fee calculation
   - Add transaction signing via CIP-30 wallet

3. **Add More DEX Integrations**
   - SundaeSwap
   - WingRiders
   - MuesliSwap
   - VyFinance

## Resources

- [Minswap Documentation](https://docs.minswap.org/)
- [Lucid Cardano](https://github.com/spacebudz/lucid)
- [CIP-30 Standard](https://cips.cardano.org/cip/CIP-0030)


