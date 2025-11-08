# Dexonic Dex Aggregator - Cardano DEX Aggregator

A decentralized exchange aggregator on the Cardano blockchain that provides lightning-fast swaps with the best rates across multiple DEXs, powered by Minswap and other leading Cardano DEXs.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- pnpm (recommended) or npm
- Lace Wallet extension for browser (Cardano wallet)

### Installation & Setup

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd DexonicDexAggregator
pnpm install
```

2. **Start the development server:**
```bash
pnpm dev
```

3. **Open your browser:**
Navigate to [http://localhost:3000](http://localhost:3000)

## 🏗️ Project Structure

```
DexonicDexAggregator/
├── app/                    # Next.js app directory
│   ├── swap/              # Swap interface
│   ├── chat/              # Chat feature
│   └── profile/           # User profile
├── components/            # React components
│   ├── swap/             # Swap-related components
│   ├── auth/             # Authentication components
│   └── ui/               # UI components
└── lib/                  # Utility functions
```

## 🎯 Project Overview

This is a frontend-only DEX aggregator interface with mock data. The project provides a beautiful UI for comparing swap rates across multiple DEXs without requiring backend services or smart contract connections.

## 🎯 Features

### Core Features
- **Multi-DEX Aggregation**: Compare rates across Minswap, SundaeSwap, WingRiders, and more
- **Minswap Integration**: Priority routing through Minswap for best rates
- **Lace Wallet Support**: Native Cardano wallet integration via CIP-30
- **Mock Swap Simulation**: Demo swap functionality with simulated results
- **Real-time Quotes**: Instant mock price quotes (ready for Minswap API integration)
- **Mobile Responsive**: Optimized for all device sizes

### Supported Tokens
- **ADA** (Cardano)
- **USDC** (USD Coin on Cardano)
- **USDT** (Tether USD on Cardano)
- **MIN** (Minswap Token)
- **WMT** (World Mobile Token)
- **SUNDAE** (SundaeSwap Token)

### Supported DEXs (Cardano)
- **Minswap** - Leading Cardano DEX with best liquidity
- **SundaeSwap** - Popular Cardano DEX
- **WingRiders** - Cardano DEX with AMM pools
- **MuesliSwap** - Order book and AMM hybrid DEX
- **VyFinance** - Cardano DeFi platform

*Note: All quotes are generated using mock data for demonstration purposes. In production, quotes will be fetched from Minswap API and other Cardano DEX APIs.*

## 🧪 Testing Features

### 1. Token Swapping
1. **Select Input Token**: Choose ADA or any supported Cardano token
2. **Enter Amount**: Input the amount you want to swap
3. **Select Output Token**: Choose your desired output token
4. **Review Quote**: Check the swap details and price impact
5. **Execute Swap**: Confirm the transaction

### 3. Cross-Address Swaps
- Toggle to "Cross Address" mode
- Enter receiver address
- Swap tokens to another wallet

### 4. Settings
- **Slippage Tolerance**: Adjust from 0.1% to custom values
- **Transaction Deadline**: Set custom deadline (default: 20 minutes)
- **MEV Protection**: Toggle on/off for MEV protection

## 📝 Mock Data & Future Integration

This project currently uses mock data for all swap quotes and balances. The UI is ready for integration with:
- **Minswap API**: For real-time quotes and swap execution
- **Blockfrost API**: For Cardano blockchain data and balance queries
- **CIP-30 Wallets**: Lace wallet integration is implemented and ready for transactions

*Note: Transaction execution requires proper Cardano transaction building using libraries like Lucid or @cardano-foundation packages.*

## 🛠️ Development

### Environment Variables
For production deployment, you may need:
```env
NEXT_PUBLIC_BLOCKFROST_URL=https://cardano-mainnet.blockfrost.io/api/v0
NEXT_PUBLIC_BLOCKFROST_API_KEY=your_blockfrost_api_key
NEXT_PUBLIC_MINSWAP_API_URL=https://api.minswap.org
```

*Currently, the project runs with mock data and doesn't require these variables.*

### Available Scripts
```bash
# Development
pnpm dev              # Start development server
pnpm build            # Build for production
pnpm start            # Start production server
pnpm lint             # Run ESLint
pnpm type-check       # Run TypeScript checks

```

### Frontend Development
```bash
# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

## 📱 Mobile Features

- **Responsive Design**: Optimized for mobile devices
- **Touch-Friendly**: Large buttons and intuitive gestures
- **Mobile Menu**: Collapsible navigation for small screens
- **Quick Actions**: Easy access to common functions

## 🔒 Security Features

- **MEV Protection**: Built-in protection against front-running
- **Slippage Control**: Customizable slippage tolerance
- **Transaction Deadlines**: Prevent stuck transactions
- **Wallet Integration**: Secure wallet connection

## 🎨 UI/UX Features

- **Dark Theme**: Modern dark interface
- **Animations**: Smooth transitions and loading states
- **Real-time Updates**: Live price and balance updates
- **Error Handling**: Clear error messages and recovery options

## 📊 Analytics & Monitoring

- **Transaction History**: Track all your swaps
- **Price Charts**: Visual price data
- **Gas Estimation**: Real-time gas cost estimates
- **Performance Metrics**: Platform statistics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the docs folder
- **Issues**: Report bugs on GitHub
- **Discord**: Join our community
- **Email**: Contact support team

## 🚀 Deployment

### Frontend Deployment (Vercel)
```bash
# Build the project
pnpm build

# Deploy to Vercel
vercel --prod
```


---

**Happy Swapping! 🚀**

*Built with ❤️ on Cardano Blockchain*

## 🔗 Resources

- [Minswap Documentation](https://docs.minswap.org/)
- [Cardano CIP-30 Standard](https://cips.cardano.org/cip/CIP-0030)
- [Lace Wallet](https://www.lace.io/)
- [Blockfrost API](https://blockfrost.io/)
