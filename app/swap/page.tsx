"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import "../../styles/swap.css";
import {
  ArrowUpDown,
  TrendingUp,
  Zap,
  RefreshCw,
  ChevronDown,
  ArrowLeft,
  LogOut,
  User,
  Users,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ChatButton } from "@/components/chat/chat-button";
import { MobileMenuBar } from "@/components/swap/mobile-menu-bar";
import { Progress } from "@/components/ui/progress";
import { Dispatch, SetStateAction } from "react";
import { useCardanoWallet } from "@/components/wallet/cardano-wallet-context";
import { CardanoWalletSelector } from "@/components/wallet/cardano-wallet-selector";
import { getTokenAssetId, getMinswapQuote, CARDANO_TOKENS } from "@/lib/minswap-api";
import type { Token as BalanceToken } from "@/lib/cardano-balance";

// Wallet display names
const WALLET_DISPLAY_NAMES: Record<string, string> = {
  lace: 'Lace',
  nami: 'Nami',
  eternl: 'Eternl',
  flint: 'Flint',
  yoroi: 'Yoroi',
  nufi: 'NuFi',
  gero: 'Gero',
  begin: 'Begin',
}

interface Token {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoUrl: string;
}

interface Quote {
  dex: string;
  outputAmount: string;
  priceImpact: string;
  fee: string;
  route: string[];
  isBest?: boolean; // Thêm thuộc tính này để fix linter error
  pool_address?: string; // Thêm thuộc tính này để lưu pool_address
}

interface AppUser {
  id: string;
  name: string;
  email: string;
  image: string;
}

const tokens: Token[] = [
  {
    symbol: "ADA",
    name: "Cardano",
    address: CARDANO_TOKENS.ADA,
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/975/small/cardano.png",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    address: CARDANO_TOKENS.USDC?.length && CARDANO_TOKENS.USDC.length > 56
      ? CARDANO_TOKENS.USDC
      : "6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104d454c44",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/6319/small/USD_Coin_icon.png",
  },
  {
    symbol: "USDT",
    name: "Tether USD",
    address: CARDANO_TOKENS.USDT?.length && CARDANO_TOKENS.USDT.length > 56
      ? CARDANO_TOKENS.USDT
      : "cef7d28dec9cdeb8c7972710ff40b93f28fc7646e02ee4a1d0614e8d47f6b5c8",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
  },
  {
    symbol: "USDM",
    name: "USD Meld",
    address: CARDANO_TOKENS.USDM?.length && CARDANO_TOKENS.USDM.length >= 56
      ? CARDANO_TOKENS.USDM
      : "c48cbb3d5e57ed56e276bc45f99ab39abe94e6cd7ac39fb402da47ad0014df105553444d",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/325/small/Tether.png", // Using USDT logo as placeholder
  },
  {
    symbol: "MIN",
    name: "Minswap Token",
    address: CARDANO_TOKENS.MIN?.length && CARDANO_TOKENS.MIN.length >= 54
      ? CARDANO_TOKENS.MIN
      : "29d222ce763455e3d7a09a665ce554f00ac89d2e99a1a83d267170c64d494e",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/25813/small/minswap.png",
  },
  {
    symbol: "WMT",
    name: "World Mobile Token",
    address: CARDANO_TOKENS.WMT?.length && CARDANO_TOKENS.WMT.length > 56
      ? CARDANO_TOKENS.WMT
      : "1d7f33bd23d85e1a25d87d86fac4f199c3197a2f7afeb662a0f34e1e776f726c646d6f62696c65746f6b656e",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/20060/small/world-mobile-token.png",
  },
  {
    symbol: "SUNDAE",
    name: "SundaeSwap Token",
    address: CARDANO_TOKENS.SUNDAE?.length && CARDANO_TOKENS.SUNDAE.length > 56
      ? CARDANO_TOKENS.SUNDAE
      : "9a9693a9a37912a5097918f97918d15240c92ab729a0b7c4aa144d7753756e646165",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/23070/small/sundaeswap.png",
  },
  // Stablecoins
  {
    symbol: "DJED",
    name: "Djed Stablecoin",
    address: CARDANO_TOKENS.DJED,
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/27143/small/djed.png",
  },
  {
    symbol: "SHEN",
    name: "Shen Reserve Coin",
    address: CARDANO_TOKENS.SHEN,
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/27144/small/shen.png",
  },
  // DEX Tokens
  {
    symbol: "WINGRIDERS",
    name: "WingRiders",
    address: CARDANO_TOKENS.WINGRIDERS?.length && CARDANO_TOKENS.WINGRIDERS.length > 56
      ? CARDANO_TOKENS.WINGRIDERS
      : "57fca08abcad049e0c4d8e1b9e7e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/25605/small/wingriders.png",
  },
  {
    symbol: "MELD",
    name: "MELD",
    address: CARDANO_TOKENS.MELD?.length && CARDANO_TOKENS.MELD.length > 56
      ? CARDANO_TOKENS.MELD
      : "6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104d454c44",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/21919/small/MELD.png",
  },
  // Infrastructure & DeFi
  {
    symbol: "LQ",
    name: "Liquid",
    address: CARDANO_TOKENS.LQ?.length && CARDANO_TOKENS.LQ.length > 56
      ? CARDANO_TOKENS.LQ
      : "da8c30857834c6ae7203935b89278c532b3995245295456f993e1d24c",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/28078/small/liquid.png",
  },
  {
    symbol: "HOSKY",
    name: "Hosky Token",
    address: CARDANO_TOKENS.HOSKY,
    decimals: 0,
    logoUrl: "https://assets.coingecko.com/coins/images/26650/small/hosky.png",
  },
  // AI & Data
  {
    symbol: "AGIX",
    name: "SingularityNET",
    address: CARDANO_TOKENS.AGIX,
    decimals: 8,
    logoUrl: "https://assets.coingecko.com/coins/images/2138/small/singularitynet.png",
  },
  {
    symbol: "COPI",
    name: "Cornucopias",
    address: CARDANO_TOKENS.COPI?.length && CARDANO_TOKENS.COPI.length > 56
      ? CARDANO_TOKENS.COPI
      : "9f5e4c6e7e8e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9e9",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/28281/small/cornucopias.png",
  },
  // Gaming & NFTs
  {
    symbol: "PXL",
    name: "Pixel",
    address: CARDANO_TOKENS.PXL?.length && CARDANO_TOKENS.PXL.length > 56
      ? CARDANO_TOKENS.PXL
      : "1d7f33bd23d85e1a25d87d86fac4f199c3197a2f7afeb662a0f34e1e50584c",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/28788/small/pixel.png",
  },
  {
    symbol: "NMKR",
    name: "NMKR Token",
    address: CARDANO_TOKENS.NMKR?.length && CARDANO_TOKENS.NMKR.length > 56
      ? CARDANO_TOKENS.NMKR
      : "6ac8ef33b510ec004fe11585f7c5a9f0c07f0c23428ab4f29c1d7d104e4d4b52",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/28035/small/nmkr.png",
  },
  // Yield & Staking
  {
    symbol: "INDY",
    name: "Indigo Protocol",
    address: CARDANO_TOKENS.INDY?.length && CARDANO_TOKENS.INDY.length > 56
      ? CARDANO_TOKENS.INDY
      : "f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b69880494e4459",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/26222/small/indigo.png",
  },
  {
    symbol: "iUSD",
    name: "Indigo USD",
    address: CARDANO_TOKENS.iUSD?.length && CARDANO_TOKENS.iUSD.length > 56
      ? CARDANO_TOKENS.iUSD
      : "f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b6988049555344",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/26867/small/iusd.png",
  },
  {
    symbol: "cBTC",
    name: "Indigo Bitcoin",
    address: CARDANO_TOKENS.cBTC?.length && CARDANO_TOKENS.cBTC.length > 56
      ? CARDANO_TOKENS.cBTC
      : "f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b6988063425443",
    decimals: 8,
    logoUrl: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",
  },
  {
    symbol: "cETH",
    name: "Indigo Ethereum",
    address: CARDANO_TOKENS.cETH?.length && CARDANO_TOKENS.cETH.length > 56
      ? CARDANO_TOKENS.cETH
      : "f66d78b4a3cb3d37afa0ec36461e51ecbde00f26c8f0a68f94b6988063455448",
    decimals: 18,
    logoUrl: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
  },
  // Community & Meme
  {
    symbol: "SNEK",
    name: "Snek",
    address: CARDANO_TOKENS.SNEK,
    decimals: 0,
    logoUrl: "https://assets.coingecko.com/coins/images/30453/small/snek.png",
  },
  {
    symbol: "FIRE",
    name: "Fire Token",
    address: CARDANO_TOKENS.FIRE,
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/30454/small/fire.png",
  },
  // Real-World Assets
  {
    symbol: "NEWM",
    name: "Newm",
    address: CARDANO_TOKENS.NEWM?.length && CARDANO_TOKENS.NEWM.length > 56
      ? CARDANO_TOKENS.NEWM
      : "da8c30857834c6ae7203935b89278c532b3995245295456f993e1d244e45574d",
    decimals: 6,
    logoUrl: "https://assets.coingecko.com/coins/images/27929/small/newm.png",
  },
];

// Mock data function to generate quotes from Cardano DEXs
const generateMockQuotes = (
  inputAmount: number,
  fromToken: Token,
  toToken: Token
): Quote[] => {
  // Cardano DEX aggregator - Minswap, SundaeSwap, WingRiders, MuesliSwap, VyFinance
  const dexes = ["Minswap", "SundaeSwap", "WingRiders", "MuesliSwap", "VyFinance"];
  
  // Calculate base rate based on token pair (example rates)
  // These are placeholder rates - real rates come from Minswap API
  let baseRate = 1.0;
  
  // ADA pairs
  if (fromToken.symbol === "ADA" && toToken.symbol === "USDC") {
    baseRate = 0.45;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "USDT") {
    baseRate = 0.45;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "MIN") {
    baseRate = 250;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "WMT") {
    baseRate = 20;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "SUNDAE") {
    baseRate = 500;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "AGIX") {
    baseRate = 3.5;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "MELD") {
    baseRate = 8;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "LQ") {
    baseRate = 0.5;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "DJED") {
    baseRate = 1.0;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "INDY") {
    baseRate = 2.5;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "SNEK") {
    baseRate = 1000000;
  } else if (fromToken.symbol === "ADA" && toToken.symbol === "HOSKY") {
    baseRate = 5000000;
  }
  
  // Reverse pairs
  else if (fromToken.symbol === "USDC" && toToken.symbol === "ADA") {
    baseRate = 2.22;
  } else if (fromToken.symbol === "USDT" && toToken.symbol === "ADA") {
    baseRate = 2.22;
  } else if (fromToken.symbol === "MIN" && toToken.symbol === "ADA") {
    baseRate = 0.004;
  } else if (fromToken.symbol === "WMT" && toToken.symbol === "ADA") {
    baseRate = 0.05;
  } else if (fromToken.symbol === "SUNDAE" && toToken.symbol === "ADA") {
    baseRate = 0.002;
  } else if (fromToken.symbol === "AGIX" && toToken.symbol === "ADA") {
    baseRate = 0.285;
  } else if (fromToken.symbol === "MELD" && toToken.symbol === "ADA") {
    baseRate = 0.125;
  } else if (fromToken.symbol === "LQ" && toToken.symbol === "ADA") {
    baseRate = 2.0;
  } else if (fromToken.symbol === "DJED" && toToken.symbol === "ADA") {
    baseRate = 1.0;
  } else if (fromToken.symbol === "INDY" && toToken.symbol === "ADA") {
    baseRate = 0.4;
  } else if (fromToken.symbol === "SNEK" && toToken.symbol === "ADA") {
    baseRate = 0.000001;
  } else if (fromToken.symbol === "HOSKY" && toToken.symbol === "ADA") {
    baseRate = 0.0000002;
  }
  
  // Stablecoin pairs
  else if (fromToken.symbol === "USDC" && toToken.symbol === "USDT") {
    baseRate = 1.0;
  } else if (fromToken.symbol === "USDT" && toToken.symbol === "USDC") {
    baseRate = 1.0;
  } else if (fromToken.symbol === "USDC" && toToken.symbol === "DJED") {
    baseRate = 1.0;
  } else if (fromToken.symbol === "DJED" && toToken.symbol === "USDC") {
    baseRate = 1.0;
  }
  
  // Use deterministic values instead of Math.random() to prevent hydration mismatch
  // Create a simple hash from inputAmount to generate consistent "random" values
  const hash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  };
  
  const seed = hash(`${inputAmount}-${fromToken.symbol}-${toToken.symbol}`);
  
  return dexes.map((dex, index) => {
    // Add some variation to make it realistic (Minswap usually has best rates)
    const rateVariation = index === 0 ? 1.02 : 0.96 + (index * 0.01); // Minswap gets 2% better rate
    const outputAmount = (inputAmount * baseRate * rateVariation).toFixed(6);
    
    // Use deterministic pseudo-random values based on seed + index
    // This ensures same values on server and client
    const pseudoRandom1 = ((seed + index * 1000) % 1000) / 1000;
    const pseudoRandom2 = ((seed + index * 2000) % 1000) / 1000;
    
    const fee = (0.3 + pseudoRandom1 * 0.2).toFixed(2); // 0.3% - 0.5% typical Cardano DEX fees
    const priceImpact = (pseudoRandom2 * 0.3).toFixed(2); // 0% - 0.3% lower impact
    
    return {
      dex,
      outputAmount,
      fee,
      priceImpact,
      route: [dex],
      isBest: index === 0, // Minswap as best quote
    };
  }).sort((a, b) => parseFloat(b.outputAmount) - parseFloat(a.outputAmount));
};
// Mock addresses for cross-address swap demo (Cardano addresses are bech32 format)
const SENDER_ADDRESS = "addr1qx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj375ykcx5xf8ym6e77qwl5z4s";
const RECEIVER_ADDRESS = "addr1q8m9x2zsux7va6w892g38tv6zsvk3xq7vn7q8xq5x0q8xq5x0q8xq5x0q8xq5x0q8xq5x0q8xq5x0q8xq5x0q8xq5x0";

// Mock balances function (no wallet connection)
function getMockBalances(tokens: Token[]): Record<string, string> {
  const mockBalances: Record<string, string> = {};
  tokens.forEach(token => {
    mockBalances[token.symbol] = "0.00";
  });
  return mockBalances;
}

function useMarketOverview() {
  const [marketData, setMarketData] = useState([
    { pair: "ADA/USDC", price: "-", change: "-", positive: true },
    { pair: "USDT/USDC", price: "-", change: "-", positive: true },
    { pair: "MIN/ADA", price: "-", change: "-", positive: true },
    { pair: "SUNDAE/ADA", price: "-", change: "-", positive: true },
    { pair: "WMT/ADA", price: "-", change: "-", positive: true },
    { pair: "AGIX/ADA", price: "-", change: "-", positive: true },
    { pair: "MELD/ADA", price: "-", change: "-", positive: true },
    { pair: "LQ/ADA", price: "-", change: "-", positive: true },
    { pair: "DJED/USDC", price: "-", change: "-", positive: true },
    { pair: "INDY/ADA", price: "-", change: "-", positive: true },
  ]);

  useEffect(() => {
    async function fetchMarket() {
      try {
        // Fetch Cardano token prices from CoinGecko via API route (to avoid CORS and rate limiting)
        const res = await fetch(
          "/api/coingecko/price?ids=cardano,usd-coin,tether,minswap,sundaeswap,world-mobile-token&vs_currencies=usd&include_24hr_change=true"
        );
        
        if (!res.ok) {
          console.warn(`[useMarketOverview] CoinGecko API error: ${res.status}`);
          // Keep existing data on error
          return;
        }
        
        const data = await res.json();
        
        // Handle API error response
        if (data.error) {
          console.warn(`[useMarketOverview] CoinGecko API error: ${data.error}`);
          return;
        }

        // ADA/USDC
        const adaPrice = data.cardano.usd;
        const adaChange = data.cardano.usd_24h_change;
        // USDT/USDC
        const usdtPrice = data.tether.usd;
        const usdtChange = data.tether.usd_24h_change;
        // MIN/ADA
        const minPrice = data.minswap?.usd || 0.001;
        const minChange = data.minswap?.usd_24h_change || 0;
        const minAda = minPrice / adaPrice;
        // SUNDAE/ADA
        const sundaePrice = data.sundaeswap?.usd || 0.002;
        const sundaeChange = data.sundaeswap?.usd_24h_change || 0;
        const sundaeAda = sundaePrice / adaPrice;
        // WMT/ADA
        const wmtPrice = data["world-mobile-token"]?.usd || 0.05;
        const wmtChange = data["world-mobile-token"]?.usd_24h_change || 0;
        const wmtAda = wmtPrice / adaPrice;
        // MIN/USDC
        const minUsdc = minPrice;

        setMarketData([
          {
            pair: "ADA/USDC",
            price: `$${adaPrice.toFixed(3)}`,
            change: `${adaChange >= 0 ? "+" : ""}${adaChange.toFixed(2)}%`,
            positive: adaChange >= 0,
          },
          {
            pair: "USDT/USDC",
            price: `$${usdtPrice.toFixed(3)}`,
            change: `${usdtChange >= 0 ? "+" : ""}${usdtChange.toFixed(2)}%`,
            positive: usdtChange >= 0,
          },
          {
            pair: "MIN/ADA",
            price: `${minAda.toFixed(6)}`,
            change: `${minChange >= 0 ? "+" : ""}${minChange.toFixed(2)}%`,
            positive: minChange >= 0,
          },
          {
            pair: "SUNDAE/ADA",
            price: `${sundaeAda.toFixed(6)}`,
            change: `${sundaeChange >= 0 ? "+" : ""}${sundaeChange.toFixed(2)}%`,
            positive: sundaeChange >= 0,
          },
          {
            pair: "WMT/ADA",
            price: `${wmtAda.toFixed(6)}`,
            change: `${wmtChange >= 0 ? "+" : ""}${wmtChange.toFixed(2)}%`,
            positive: wmtChange >= 0,
          },
          {
            pair: "MIN/USDC",
            price: `$${minUsdc.toFixed(4)}`,
            change: `${minChange >= 0 ? "+" : ""}${minChange.toFixed(2)}%`,
            positive: minChange >= 0,
          },
        ]);
      } catch (e) {
        // fallback giữ nguyên data cũ
      }
    }
    fetchMarket();
    // Increase interval to 5 minutes to avoid rate limiting (429 errors)
    const interval = setInterval(fetchMarket, 5 * 60_000); // refresh mỗi 5 phút
    return () => clearInterval(interval);
  }, []);
  return marketData;
}

// Mapping dex_id sang tên DEX (Cardano)
function getDexName(quote: any) {
  const dex = (quote.dex || "").toLowerCase().trim();
  // Cardano DEX names
  if (dex === "minswap") return "Minswap";
  if (dex === "sundaeswap") return "SundaeSwap";
  if (dex === "wingriders") return "WingRiders";
  if (dex === "muesliswap") return "MuesliSwap";
  if (dex === "vyfinance") return "VyFinance";
  // Fallback
  return quote.dex || "Unknown DEX";
}

export default function SwapPage() {
  // Cardano wallet integration (CIP-30)
  const {
    connected,
    address,
    addresses,
    network,
    balance,
    walletType,
    availableWallets,
    connectionStatus,
    connect,
    disconnect,
    signTransaction,
    submitTransaction,
    getTokenBalance,
    getTokenBalances,
    hasSignature,
    error: walletError,
  } = useCardanoWallet()
  const [fromToken, setFromToken] = useState<Token>(tokens[0]);
  const [toToken, setToToken] = useState<Token>(tokens[1]);
  const [fromAmount, setFromAmount] = useState("");
  const [isSwapping, setIsSwapping] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [isLoadingQuotes, setIsLoadingQuotes] = useState(false);
  const [showFromDropdown, setShowFromDropdown] = useState(false);
  const [showToDropdown, setShowToDropdown] = useState(false);
  const [fromTokenSearch, setFromTokenSearch] = useState("");
  const [toTokenSearch, setToTokenSearch] = useState("");
  const [activeSwapTab, setActiveSwapTab] = useState("swap");
  const [swapMode, setSwapMode] = useState<"same-address" | "cross-address">(
    "same-address"
  );
  const [receiverAddress, setReceiverAddress] = useState(RECEIVER_ADDRESS);

  // Balances state
  const [fromBalance, setFromBalance] = useState<string>("0.00");
  const [toBalance, setToBalance] = useState<string>("0.00");
  const [isLoadingBalance, setIsLoadingBalance] = useState<boolean>(false);
  const [tokenBalances, setTokenBalances] = useState<Record<string, string>>({});

  // Mock balances (fallback when wallet not connected)
  const balances = getMockBalances(tokens);
  
  // Function to fetch balances (memoized with useCallback)
  // Use refs to avoid dependency issues
  const fromTokenRef = useRef(fromToken);
  const toTokenRef = useRef(toToken);
  
  // Update refs when tokens change
  useEffect(() => {
    fromTokenRef.current = fromToken;
    toTokenRef.current = toToken;
  }, [fromToken, toToken]);

  const fetchBalances = useCallback(async () => {
    const currentFromToken = fromTokenRef.current;
    const currentToToken = toTokenRef.current;
    
    if (!connected || !address || !getTokenBalance) {
      // Use mock balances when wallet not connected
      const mockBalances = getMockBalances(tokens);
      const fromBalanceValue = mockBalances[currentFromToken.symbol] || "0.00";
      const toBalanceValue = mockBalances[currentToToken.symbol] || "0.00";
      setFromBalance(fromBalanceValue);
      setToBalance(toBalanceValue);
      setTokenBalances(mockBalances);
      return;
    }

    setIsLoadingBalance(true);

    try {
      console.log(`🔄 Fetching balances for wallet...`);
      console.log(`🔄 Tokens to fetch:`, tokens.map(t => ({ symbol: t.symbol, address: t.address.substring(0, 20) + '...' })));
      
      // Fetch balances for all tokens at once
      const allBalances = await getTokenBalances(tokens as BalanceToken[])
      
      console.log(`📊 Fetched all balances:`, allBalances);
      console.log(`📊 Token symbols in result:`, Object.keys(allBalances));
      
      // Update tokenBalances state with all fetched balances
      setTokenBalances(allBalances)
      
      const fromTokenBalance = allBalances[currentFromToken.symbol] ?? "0.00"
      const toTokenBalance = allBalances[currentToToken.symbol] ?? "0.00"
      
      // Update state
      setFromBalance(fromTokenBalance);
      setToBalance(toTokenBalance);
      
      console.log(`✅ Fetched balances: ${currentFromToken.symbol}=${fromTokenBalance}, ${currentToToken.symbol}=${toTokenBalance}`);
      console.log(`✅ All token balances updated in state`);
    } catch (error) {
      console.error("Error fetching token balances:", error);
      // Fallback to mock balances on error
      const mockBalances = getMockBalances(tokens);
      const fromBalanceValue = mockBalances[currentFromToken.symbol] || "0.00";
      const toBalanceValue = mockBalances[currentToToken.symbol] || "0.00";
      setFromBalance(fromBalanceValue);
      setToBalance(toBalanceValue);
    } finally {
      setIsLoadingBalance(false);
    }
  }, [connected, address, getTokenBalance, getTokenBalances, tokens]);

  // Track if we've already fetched balances to avoid infinite loops
  const hasFetchedRef = useRef(false);
  const lastFromTokenRef = useRef<string | null>(null);
  const lastToTokenRef = useRef<string | null>(null);
  const fetchBalancesRef = useRef(fetchBalances);
  
  // Update ref when fetchBalances changes (to avoid stale closure)
  useEffect(() => {
    fetchBalancesRef.current = fetchBalances;
  }, [fetchBalances]);

  // Fetch balances when wallet connects
  useEffect(() => {
    if (connected && address && getTokenBalance) {
      // Reset fetch flag when wallet connects
      hasFetchedRef.current = false;
      // Small delay to ensure wallet connection is fully established
      const timer = setTimeout(() => {
        if (!hasFetchedRef.current) {
          fetchBalancesRef.current();
          hasFetchedRef.current = true;
        }
      }, 1000);

      return () => clearTimeout(timer);
    } else {
      // Reset to mock balances when disconnected
      hasFetchedRef.current = false;
      const mockBalances = getMockBalances(tokens);
      const fromBalanceValue = mockBalances[fromToken.symbol] || "0.00";
      const toBalanceValue = mockBalances[toToken.symbol] || "0.00";
      setFromBalance(fromBalanceValue);
      setToBalance(toBalanceValue);
      setTokenBalances(mockBalances);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected, address, getTokenBalance]);

  // Fetch balances after signature verification (verify ví)
  const hasSignatureRef = useRef(false);

  useEffect(() => {
    if (connected && address && getTokenBalance && hasSignature && !hasSignatureRef.current) {
      hasSignatureRef.current = true;
      console.log("🔐 Wallet verified! Fetching token balances...");
      // Fetch balances immediately after verification (only once)
      const timer = setTimeout(() => {
        fetchBalancesRef.current();
      }, 500);

      return () => clearTimeout(timer);
    }
    if (!hasSignature) {
      hasSignatureRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSignature, connected, address, getTokenBalance]);

  // Fetch balances when tokens change (if wallet is connected)
  useEffect(() => {
    if (connected && address && getTokenBalance) {
      // Only fetch if tokens actually changed
      const fromChanged = lastFromTokenRef.current !== fromToken.symbol;
      const toChanged = lastToTokenRef.current !== toToken.symbol;
      
      if (fromChanged || toChanged) {
        lastFromTokenRef.current = fromToken.symbol;
        lastToTokenRef.current = toToken.symbol;
        // Use a small delay to avoid rapid successive calls
        const timer = setTimeout(() => {
          fetchBalancesRef.current();
        }, 300);
        
        return () => clearTimeout(timer);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromToken.symbol, toToken.symbol, connected, address, getTokenBalance]);

  const fromDropdownRef = useRef<HTMLDivElement>(null);
  const toDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        showFromDropdown &&
        fromDropdownRef.current &&
        !fromDropdownRef.current.contains(event.target as Node)
      ) {
        setShowFromDropdown(false);
      }
      if (
        showToDropdown &&
        toDropdownRef.current &&
        !toDropdownRef.current.contains(event.target as Node)
      ) {
        setShowToDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showFromDropdown, showToDropdown]);

  useEffect(() => {
    if (!showFromDropdown) {
      setFromTokenSearch("");
    }
  }, [showFromDropdown]);

  useEffect(() => {
    if (!showToDropdown) {
      setToTokenSearch("");
    }
  }, [showToDropdown]);

  const filteredFromTokens = tokens
    .filter((token) => token.symbol !== toToken.symbol)
    .filter((token) => {
      const query = fromTokenSearch.trim().toLowerCase();
      if (!query) return true;
      return (
        token.symbol.toLowerCase().includes(query) ||
        token.name.toLowerCase().includes(query)
      );
    });

  const filteredToTokens = tokens
    .filter((token) => token.symbol !== fromToken.symbol)
    .filter((token) => {
      const query = toTokenSearch.trim().toLowerCase();
      if (!query) return true;
      return (
        token.symbol.toLowerCase().includes(query) ||
        token.name.toLowerCase().includes(query)
      );
    });


  // Check for existing user session
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  // Fetch quotes from Minswap API (with fallback to mock data)
  const fetchQuotes = async () => {
    if (!fromAmount) {
      setQuotes([]);
      return;
    }
    // Chuẩn hóa dấu phẩy thành dấu chấm
    const cleanAmount = fromAmount.replace(",", ".");
    const parsedAmount = Number.parseFloat(cleanAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setQuotes([]);
      return;
    }

    setIsLoadingQuotes(true);

    try {
      // Try to fetch from Minswap API first
      try {
        const { getMinswapQuote } = await import('@/lib/minswap-api');
        
        // Convert amount to smallest unit (lovelace for ADA)
        const amountInSmallestUnit = (
          parsedAmount * Math.pow(10, fromToken.decimals)
        ).toString();
        
        const minswapQuote = await getMinswapQuote({
          fromToken: fromToken.symbol,
          toToken: toToken.symbol,
          amountIn: amountInSmallestUnit,
          slippage: 1, // 1% default slippage
        });

        if (minswapQuote) {
          // Convert output amount from smallest unit to display unit
          const outputAmount = (
            parseFloat(minswapQuote.amountOut) / Math.pow(10, toToken.decimals)
          ).toFixed(6);

          // Create quote in our format
          const quote: Quote = {
            dex: 'Minswap',
            outputAmount,
            fee: parseFloat(minswapQuote.fee).toFixed(2),
            priceImpact: parseFloat(minswapQuote.priceImpact).toFixed(2),
            route: minswapQuote.route || [fromToken.symbol, toToken.symbol],
            isBest: true,
          };

          // For now, use Minswap quote + generate mock quotes for other DEXs
          const mockQuotes = generateMockQuotes(parsedAmount, fromToken, toToken);
          const otherDexQuotes = mockQuotes.filter(q => q.dex !== 'Minswap');
          
          // Combine: Minswap (real) + others (mock)
          const allQuotes = [quote, ...otherDexQuotes].sort(
            (a, b) => parseFloat(b.outputAmount) - parseFloat(a.outputAmount)
          );
          
          setQuotes(allQuotes);
          console.log("✅ Fetched Minswap quote:", quote);
          console.log("📊 All quotes:", allQuotes);
          return;
        }
      } catch (apiError) {
        console.warn("⚠️ Minswap API failed, using mock data:", apiError);
        console.log("💡 Tip: Check console for Minswap API endpoint errors");
        console.log("💡 The app will fall back to mock data for demonstration");
      }

      // Fallback to mock quotes if API fails
      console.log("🔄 Falling back to mock quotes...");
      const mockQuotes = generateMockQuotes(parsedAmount, fromToken, toToken);
      console.log("📊 Generated mock quotes (fallback):", mockQuotes);
      console.log("📊 Mock quotes count:", mockQuotes.length);
      console.log("📊 Mock quotes details:", mockQuotes.map(q => ({ dex: q.dex, outputAmount: q.outputAmount })));
      setQuotes(mockQuotes);
    } catch (error) {
      console.error("❌ Error generating quotes:", error);
      // Fallback to mock data on error
      const mockQuotes = generateMockQuotes(parsedAmount, fromToken, toToken);
      console.log("📊 Generated mock quotes (error fallback):", mockQuotes);
      setQuotes(mockQuotes);
    } finally {
      setIsLoadingQuotes(false);
    }
  };

  useEffect(() => {
    if (fromAmount) {
      const debounce = setTimeout(fetchQuotes, 800);
      return () => clearTimeout(debounce);
    } else {
      setQuotes([]);
    }
  }, [fromAmount, fromToken, toToken]);



  const swapTokens = () => {
    const temp = fromToken;
    setFromToken(toToken);
    setToToken(temp);
  };

  // Execute swap (CIP-30 compatible)
  const executeSwap = async () => {
    if (!connected || !address) {
      alert("Please connect your Cardano wallet first!");
      return;
    }
    
    // Calculate bestQuote from current quotes
    const SUPPORTED_DEXS = [
      "Minswap",
      "SundaeSwap",
      "WingRiders",
      "MuesliSwap",
      "VyFinance",
    ];
    
    const sortedQuotes = quotes
      .slice()
      .filter((q) => {
        const output = parseFloat(q.outputAmount);
        return !isNaN(output) && output > 0 && SUPPORTED_DEXS.includes(q.dex);
      })
      .sort((a, b) => parseFloat(b.outputAmount) - parseFloat(a.outputAmount));
    
    const currentBestQuote = sortedQuotes.length > 0 ? sortedQuotes[0] : null;
    
    if (!currentBestQuote || Number.parseFloat(currentBestQuote.outputAmount) <= 0) {
      alert("No valid quote available. Please try again.");
      return;
    }
    
    setIsSwapping(true);
    
    try {
      // TODO: Build actual Cardano transaction using Lucid or @cardano-foundation packages
      // For now, simulate swap delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful swap (in production, this would sign and submit transaction via wallet)
      alert(`Swap simulation completed successfully!\n\nYou would receive ${currentBestQuote.outputAmount} ${toToken.symbol} for ${fromAmount} ${fromToken.symbol}\n\nBest rate from: ${currentBestQuote.dex}\n\nNote: This is a simulation. Real swaps require transaction building and signing.`);
      
      setFromAmount("");
      setQuotes([]);
      // In production, refresh balances from wallet after swap
    } catch (error) {
      console.error("Swap simulation failed:", error);
      alert("Swap simulation failed. Please try again.");
    } finally {
      setIsSwapping(false);
    }
  };

  // Execute swap on specific DEX (CIP-30 compatible)
  const executeSwapOnDex = async (quote: Quote) => {
    if (!connected || !address) {
      alert("Please connect your Cardano wallet first!");
      return;
    }

    if (!quote || Number.parseFloat(quote.outputAmount) <= 0) {
      alert("Invalid quote for this DEX. Please try again.");
      return;
    }

    setIsSwapping(true);
    
    try {
      // TODO: Build actual Cardano transaction for this specific DEX
      // For now, simulate swap delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful swap (in production, this would sign and submit transaction via wallet)
      alert(`Swap simulation completed successfully on ${quote.dex}!\n\nYou would receive ${quote.outputAmount} ${toToken.symbol} for ${fromAmount} ${fromToken.symbol}\n\nNote: This is a simulation. Real swaps require transaction building and signing.`);
      
      setFromAmount("");
      setQuotes([]);
      // In production, refresh balances from wallet after swap
    } catch (error) {
      console.error("Swap simulation failed:", error);
      alert("Swap simulation failed. Please try again.");
    } finally {
      setIsSwapping(false);
    }
  };

  // Cardano DEX aggregator - supported DEXs
  const SUPPORTED_DEXS = [
    "Minswap",
    "SundaeSwap",
    "WingRiders",
    "MuesliSwap",
    "VyFinance",
  ];
  // Debug: Log all quotes before filtering
  console.log("🔍 DEBUG: All quotes before filtering:", quotes.map(q => ({ dex: q.dex, outputAmount: q.outputAmount, isValid: !isNaN(parseFloat(q.outputAmount)) && parseFloat(q.outputAmount) > 0 })));
  console.log("🔍 DEBUG: SUPPORTED_DEXS:", SUPPORTED_DEXS);
  
  const sortedQuotes = quotes
    .slice()
    .filter((q) => {
      const output = parseFloat(q.outputAmount);
      const isValidOutput = !isNaN(output) && output > 0;
      const isSupportedDex = SUPPORTED_DEXS.includes(q.dex);
      
      if (!isValidOutput) {
        console.warn(`⚠️ Quote filtered out - invalid output:`, { dex: q.dex, outputAmount: q.outputAmount, output });
      }
      if (!isSupportedDex) {
        console.warn(`⚠️ Quote filtered out - unsupported DEX:`, { dex: q.dex, supported: SUPPORTED_DEXS });
      }
      
      // Loại bỏ Aggregator và các DEX không hỗ trợ
      return isValidOutput && isSupportedDex;
    })
    .sort((a, b) => parseFloat(b.outputAmount) - parseFloat(a.outputAmount))
    .slice(0, 6); // Chỉ hiển thị 6 DEX đầu tiên

  // Tính toán bestQuote từ sortedQuotes (chỉ các DEX hiển thị trong bảng)
  const bestQuote = sortedQuotes.length > 0 ? sortedQuotes[0] : null;

  // Debug log để kiểm tra sortedQuotes
  console.log(
    "🔍 DEBUG: sortedQuotes after filtering and sorting:",
    sortedQuotes.map((q) => ({ dex: q.dex, outputAmount: q.outputAmount }))
  );

  // Reset tất cả isBest về false trước
  quotes.forEach((quote) => {
    quote.isBest = false;
  });

  // Gắn badge "Best" cho quote có output cao nhất trong bảng Compare DEX Quotes
  if (bestQuote) {
    const bestQuoteInOriginal = quotes.find((q) => q.dex === bestQuote.dex);
    if (bestQuoteInOriginal) {
      bestQuoteInOriginal.isBest = true;
    }
  }

  // Debug log để kiểm tra bestQuote
  if (bestQuote) {
    console.log("🔍 DEBUG: Best quote found:", {
      dex: bestQuote.dex,
      outputAmount: bestQuote.outputAmount,
      allQuotes: quotes.map((q) => ({
        dex: q.dex,
        outputAmount: q.outputAmount,
      })),
    });

    // Kiểm tra xem bestQuote có thực sự là cao nhất không
    const validQuotes = quotes.filter((q) => {
      const output = Number.parseFloat(q.outputAmount);
      return !isNaN(output) && output > 0;
    });

    if (validQuotes.length > 0) {
      const maxOutput = Math.max(
        ...validQuotes.map((q) => Number.parseFloat(q.outputAmount))
      );
      const maxDex = validQuotes.find(
        (q) => Number.parseFloat(q.outputAmount) === maxOutput
      );
      console.log(
        "🔍 DEBUG: Verification - Max output:",
        maxOutput,
        "Max DEX:",
        maxDex?.dex
      );

      if (Number.parseFloat(bestQuote.outputAmount) !== maxOutput) {
        console.error("❌ ERROR: Best quote is not the highest!");
      } else {
        console.log("✅ SUCCESS: Best quote is correct!");
      }
    } else {
      console.log("⚠️ WARNING: No valid quotes found");
    }
  }

  // Debug log để kiểm tra tất cả quotes và sắp xếp
  const validQuotesForDebug = quotes
    .map((q: Quote) => ({
      dex: q.dex,
      outputAmount: parseFloat(q.outputAmount),
    }))
    .filter((q) => !isNaN(q.outputAmount) && q.outputAmount > 0)
    .sort((a: any, b: any) => b.outputAmount - a.outputAmount);

  console.log(
    "🔍 DEBUG: All quotes sorted by outputAmount:",
    validQuotesForDebug
  );

  // Thêm state cho timer
  const REFRESH_INTERVAL = 30; // giây
  // Thay thế state timer:
  const REFRESH_INTERVAL_MS = REFRESH_INTERVAL * 1000;
  const [refreshTimerMs, setRefreshTimerMs] = useState(REFRESH_INTERVAL_MS);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Reset timer khi input thay đổi
  useEffect(() => {
    setRefreshTimerMs(REFRESH_INTERVAL_MS);
  }, [fromAmount, fromToken, toToken]);

  // Thay đổi useEffect cho timer:
  useEffect(() => {
    if (isLoadingQuotes) {
      setRefreshTimerMs(REFRESH_INTERVAL_MS);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    if (!fromAmount || isLoadingQuotes) return;
    timerRef.current = setInterval(() => {
      setRefreshTimerMs((prev) => {
        if (prev <= 50) {
          clearInterval(timerRef.current!);
          fetchQuotes();
          return REFRESH_INTERVAL_MS;
        }
        return prev - 50;
      });
    }, 50);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fromAmount, fromToken, toToken, isLoadingQuotes]);

  const marketData = useMarketOverview();

  // Add real-time price display component
  const [realPrice, setRealPrice] = useState<string>("-");

  // Thêm hàm fetchRealPoolPrice để lấy giá từ pool thực tế
  async function fetchRealPoolPrice(
    fromToken: Token,
    toToken: Token,
    setRealPrice: Dispatch<SetStateAction<string>>
  ) {
    // Fetch real price for ADA/USDC from CoinGecko or Minswap API
    if (fromToken.symbol === "ADA" && toToken.symbol === "USDC") {
      try {
        // Fetch from CoinGecko via API route (to avoid CORS and rate limiting)
        const res = await fetch(
          "/api/coingecko/price?ids=cardano,usd-coin&vs_currencies=usd"
        );
        
        if (!res.ok) {
          console.warn(`[fetchRealPoolPrice] CoinGecko API error: ${res.status}`);
          return;
        }
        
        const data = await res.json();
        
        // Handle API error response
        if (data.error) {
          console.warn(`[fetchRealPoolPrice] CoinGecko API error: ${data.error}`);
          return;
        }
        
        if (data.cardano && data["usd-coin"]) {
          const adaPrice = data.cardano.usd;
          setRealPrice(`$${adaPrice.toFixed(3)}`);
          return;
        }
      } catch (e) {
        console.warn(`[fetchRealPoolPrice] Error:`, e);
        // fallback giữ nguyên giá cũ
      }
    }
    // Nếu không phải cặp hỗ trợ, hoặc lỗi, đặt giá trị mặc định
    setRealPrice("-");
  }

  // Thêm useEffect để tự động fetch giá pool mỗi 5 phút khi chọn cặp token (to avoid rate limiting)
  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined;
    if (fromToken && toToken) {
      // Fetch ngay lần đầu
      fetchRealPoolPrice(fromToken, toToken, setRealPrice);
      // Sau đó cứ 5 phút fetch lại (to avoid 429 rate limiting errors)
      intervalId = setInterval(() => {
        fetchRealPoolPrice(fromToken, toToken, setRealPrice);
      }, 5 * 60_000); // 5 minutes
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [fromToken, toToken]);

  // Note: suppressHydrationWarning is used on root div to handle browser extensions
  // that may inject attributes (like bis_skin_checked) causing hydration mismatches
  return (
    <div
      className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black relative overflow-hidden"
      suppressHydrationWarning={true}
    >
      {/* Animated Background */}
      <div className="absolute inset-0" suppressHydrationWarning>
        <div className="absolute top-0 left-0 w-72 h-72 bg-yellow-500 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob" suppressHydrationWarning></div>
        <div className="absolute top-0 right-0 w-72 h-72 bg-yellow-400 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob animation-delay-2000" suppressHydrationWarning></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-yellow-600 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob animation-delay-4000" suppressHydrationWarning></div>
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-blob animation-delay-6000" suppressHydrationWarning></div>
      </div>

      <div className="relative z-10 min-h-screen" suppressHydrationWarning>
        {/* Top Navigation Bar */}
        <nav className="swap-nav px-4 py-3" suppressHydrationWarning>
          <div className="container mx-auto flex items-center justify-between" suppressHydrationWarning>
            <div className="flex items-center space-x-6" suppressHydrationWarning>
              <Link
                href="/"
                className="flex items-center text-gray-300 hover:text-yellow-400 transition-colors"
                suppressHydrationWarning
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                <img
                  src="/dexonic-logo-yellow-500.svg"
                  alt="Dexonic"
                  className="w-8 h-8 mr-2"
                />
                <span className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                  Dexonic Dex Aggregator
                </span>
              </Link>

              {/* Navigation Links */}
              <div className="hidden md:flex items-center space-x-6" suppressHydrationWarning>
                <button className="swap-nav-link active text-yellow-400 font-semibold pb-1" suppressHydrationWarning>
                  Swap
                </button>
                <button className="swap-nav-link" suppressHydrationWarning>Limit</button>
                <button className="swap-nav-link" suppressHydrationWarning>DCA</button>
                <button className="swap-nav-link" suppressHydrationWarning>Cross-chain</button>
              </div>
            </div>

            {/* Right Side - Network & Wallet */}
            <div className="flex items-center gap-4 h-12" suppressHydrationWarning>
              {/* Network Selector */}
              <div className="network-selector flex items-center space-x-2 rounded-lg px-4 py-2 h-12 min-h-[48px] bg-[#181c23] border border-gray-600" suppressHydrationWarning>
                <div className="w-6 h-6 flex items-center justify-center rounded-full bg-blue-500" suppressHydrationWarning>
                  <img
                    src="https://assets.coingecko.com/coins/images/975/small/cardano.png"
                    alt="Cardano"
                    className="w-5 h-5 object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/default-token.svg';
                    }}
                    suppressHydrationWarning
                  />
                </div>
                <span className="text-white text-sm" suppressHydrationWarning>
                  {network === 'mainnet' ? 'Cardano Mainnet' : network === 'testnet' ? 'Cardano Testnet' : 'Cardano Mainnet'}
                </span>
                <ChevronDown className="w-4 h-4 text-white" />
              </div>

              {/* Cardano Wallet Selector */}
              <div className="flex items-center h-12" suppressHydrationWarning>
                <CardanoWalletSelector />
              </div>
              {connected && (
                <Button
                  onClick={disconnect}
                  variant="outline"
                  size="sm"
                  className="h-12 min-h-[48px]"
                  suppressHydrationWarning
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>
        </nav>

        {/* Mobile Menu Bar */}
        <MobileMenuBar />

        {/* Main Content */}
        <div className="container mx-auto px-4 py-6" suppressHydrationWarning>
          <div className="flex gap-6" suppressHydrationWarning>
            {/* Left Sidebar - Settings */}
            <div className="hidden lg:block w-80" suppressHydrationWarning>

              <Card className="settings-panel mb-4" suppressHydrationWarning>
                <CardContent className="p-4" suppressHydrationWarning>
                  <h3 className="text-white font-semibold mb-3 flex items-center" suppressHydrationWarning>
                    <Zap className="w-4 h-4 mr-2" />
                    Swap Settings
                  </h3>

                  {/* Wallet Status */}
                  {connected && address && (
                    <div className="wallet-status mb-4 p-3 rounded-lg" suppressHydrationWarning>
                      <div className="flex items-center space-x-2 mb-2" suppressHydrationWarning>
                        <div className="w-2 h-2 bg-green-400 rounded-full" suppressHydrationWarning></div>
                        <span className="text-sm font-medium text-white" suppressHydrationWarning>
                          {walletType 
                            ? `${WALLET_DISPLAY_NAMES[walletType] || 'Cardano'} Wallet Connected`
                            : "Cardano Wallet Connected"}
                        </span>
                      </div>
                      <div className="w-full flex justify-center" suppressHydrationWarning>
                        <code className="text-xs text-gray-400 font-mono text-center" suppressHydrationWarning>
                          {address.slice(0, 10)}...{address.slice(-6)}
                        </code>
                      </div>
                    </div>
                  )}

                  {/* Slippage Tolerance */}
                  <div className="mb-4" suppressHydrationWarning>
                    <label className="text-sm text-gray-300 mb-2 block" suppressHydrationWarning>
                      Slippage Tolerance
                    </label>
                    <div className="flex space-x-2" suppressHydrationWarning>
                      {["0.1%", "0.5%", "1%"].map((slippage) => (
                        <button
                          key={slippage}
                          className="slippage-button px-3 py-1 text-xs rounded"
                          suppressHydrationWarning
                        >
                          {slippage}
                        </button>
                      ))}
                      <input
                        type="text"
                        placeholder="Custom"
                        className="swap-input px-2 py-1 text-xs w-16"
                        suppressHydrationWarning
                      />
                    </div>
                  </div>

                  {/* Transaction Deadline */}
                  <div className="mb-4" suppressHydrationWarning>
                    <label className="text-sm text-gray-300 mb-2 block" suppressHydrationWarning>
                      Transaction Deadline
                    </label>
                    <div className="flex items-center space-x-2" suppressHydrationWarning>
                      <input
                        type="number"
                        defaultValue="20"
                        className="swap-input px-3 py-2 w-20"
                        suppressHydrationWarning
                      />
                      <span className="text-gray-400 text-sm" suppressHydrationWarning>minutes</span>
                    </div>
                  </div>

                  {/* MEV Protection */}
                  <div className="flex items-center justify-between" suppressHydrationWarning>
                    <span className="text-sm text-gray-300" suppressHydrationWarning>
                      MEV Protection
                    </span>
                    <button className="mev-toggle w-10 h-6 rounded-full relative" suppressHydrationWarning>
                      <div className="w-4 h-4 bg-black rounded-full absolute right-1 top-1" suppressHydrationWarning></div>
                    </button>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Transactions */}
              <Card className="swap-card" suppressHydrationWarning>
                <CardContent className="p-4" suppressHydrationWarning>
                  <h3 className="text-white font-semibold mb-3" suppressHydrationWarning>
                    Recent Transactions
                  </h3>
                  <div className="space-y-2" suppressHydrationWarning>
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="transaction-item flex items-center justify-between p-2 rounded"
                        suppressHydrationWarning
                      >
                        <div className="flex items-center space-x-2" suppressHydrationWarning>
                          <div className="w-2 h-2 bg-blue-400 rounded-full" suppressHydrationWarning></div>
                          <span className="text-sm text-gray-300" suppressHydrationWarning>
                            ADA → USDC
                          </span>
                        </div>
                        <span className="text-xs text-gray-400" suppressHydrationWarning>2m ago</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Center - Main Swap Interface */}
            <div className="flex-1 max-w-md mx-auto lg:mx-0" style={{ overflow: 'visible' }} suppressHydrationWarning>
              {/* Swap Card */}
              <Card className="swap-card p-6" style={{ overflow: 'visible' }} suppressHydrationWarning>
                <CardContent className="p-6" style={{ overflow: 'visible', position: 'relative' }} suppressHydrationWarning>
                  {/* Swap Header */}
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white">Swap</h2>
                    <div className="flex items-center space-x-2">
                      <button className="swap-button-secondary p-2 rounded-lg">
                        <RefreshCw className="w-4 h-4" />
                      </button>
                      <button className="swap-button-secondary p-2 rounded-lg">
                        <svg
                          className="w-4 h-4"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Real-time Price Display */}
                  {fromToken.symbol === "ADA" && toToken.symbol === "USDC" && (
                    <div className="mb-4 p-3 bg-gradient-to-r from-blue-400/10 to-blue-600/10 border border-blue-400/20 rounded-lg" suppressHydrationWarning>
                      <div className="flex items-center justify-between" suppressHydrationWarning>
                        <div className="flex items-center space-x-2" suppressHydrationWarning>
                          <TrendingUp className="w-4 h-4 text-blue-400" />
                          <span className="text-sm text-gray-300" suppressHydrationWarning>
                            Real-time ADA/USDC Price:
                          </span>
                        </div>
                        <span className="text-lg font-bold text-yellow-400" suppressHydrationWarning>
                          {realPrice}
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 mt-1" suppressHydrationWarning>
                        From PancakeSwap Pool • Updates every 30s
                      </div>
                    </div>
                  )}

                  {/* Swap Mode Selector */}
                  <div className="flex flex-col w-full max-w-md mb-4" suppressHydrationWarning>
                    <span className="text-sm text-gray-300 mb-2 text-left" suppressHydrationWarning>
                      Swap Mode:
                    </span>
                    <div className="swap-mode-selector flex justify-center items-center gap-0 bg-[#23272f] rounded-xl p-1 w-full" suppressHydrationWarning>
                      <button
                        onClick={() => setSwapMode("same-address")}
                        className={`swap-mode-button w-1/2 flex-1 py-3 rounded-xl text-base font-semibold flex items-center justify-center transition-colors duration-150 ${
                          swapMode === "same-address"
                            ? "active bg-gradient-to-r from-yellow-400 to-yellow-600 text-black shadow-lg"
                            : "text-gray-300"
                        }`}
                      >
                        <User className="w-5 h-5 mr-2" />
                        Same Address
                      </button>
                      <button
                        onClick={() => setSwapMode("cross-address")}
                        className={`swap-mode-button w-1/2 flex-1 py-3 rounded-xl text-base font-semibold flex items-center justify-center transition-colors duration-150 ${
                          swapMode === "cross-address"
                            ? "active bg-gradient-to-r from-yellow-400 to-yellow-600 text-black shadow-lg"
                            : "text-gray-300"
                        }`}
                      >
                        <Users className="w-5 h-5 mr-2" />
                        Cross Address
                      </button>
                    </div>
                  </div>

                  {/* Receiver Address Input (for cross-address mode) */}
                  {swapMode === "cross-address" && (
                    <div className="mb-4" suppressHydrationWarning>
                      <label className="text-sm font-medium text-gray-300 mb-2 block" suppressHydrationWarning>
                        Receiver Address
                      </label>
                      <Input
                        type="text"
                        value={
                          receiverAddress === RECEIVER_ADDRESS
                            ? ""
                            : receiverAddress
                        }
                        onChange={(e) => setReceiverAddress(e.target.value)}
                        placeholder={
                          !connected
                            ? "Enter Receiver Address First"
                            : "Add Receiver Address"
                        }
                        className="swap-input"
                      />
                      <div className="cross-address-info flex items-center justify-between mt-2 p-2 rounded-lg" suppressHydrationWarning>
                        <span className="text-xs text-gray-400" suppressHydrationWarning>
                          Sender:{" "}
                          {!connected
                            ? "Add You Wallet First"
                            : address
                            ? `${address.slice(0, 10)}...${address.slice(-6)}`
                            : "Add You Wallet First"}
                        </span>
                        <span className="text-xs text-gray-400" suppressHydrationWarning>
                          Receiver:{" "}
                          {receiverAddress === RECEIVER_ADDRESS
                            ? "Add Receiver Address First"
                            : receiverAddress
                            ? `${receiverAddress.slice(
                                0,
                                10
                              )}...${receiverAddress.slice(-6)}`
                            : "Add Receiver Address First"}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Wallet Connection Status */}
                  {!connected && (
                    <div className="wallet-status disconnected mb-4 p-3 rounded-lg">
                      <div className="text-center">
                        {availableWallets.length === 0 ? (
                          <div className="space-y-2">
                            <p className="text-sm text-red-400">
                              No wallets detected
                            </p>
                            <p className="text-xs text-gray-400">
                              Please install a wallet extension
                            </p>
                            <div className="flex space-x-2 justify-center">
                              <Button
                                onClick={() =>
                                  window.open("https://www.lace.io/", "_blank")
                                }
                                variant="outline"
                                size="sm"
                              >
                                Install Lace Wallet
                              </Button>
                            </div>
                          </div>
                        ) : connectionStatus === "error" ? (
                          <div className="space-y-2">
                            <p className="text-sm text-red-400">
                              Connection failed
                            </p>
                            <p className="text-xs text-gray-400">
                              Please check your Lace wallet extension
                            </p>
                          </div>
                        ) : connected && hasSignature ? (
                          <div className="space-y-2">
                            <p className="text-sm text-green-400">
                              ✓ Wallet verified and connected
                            </p>
                            {isLoadingBalance ? (
                              <p className="text-xs text-gray-400">
                                Loading balances...
                              </p>
                            ) : (
                              <div className="text-xs text-gray-400 space-y-1">
                                <div>
                                  {fromToken.symbol} Balance: {fromBalance}
                                </div>
                                <div>
                                  {toToken.symbol} Balance: {toBalance}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-white">
                            Connect your Cardano wallet to start trading
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* From Token */}
                  <div className="space-y-4">
                    <div className="relative z-50">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium text-gray-300">
                          You pay
                        </label>
                        <div className="flex items-center gap-2">
                          {connected && Number(fromBalance) > 0 && (
                            <button
                              type="button"
                              className="px-2 py-0.5 rounded bg-white text-yellow-500 text-xs font-semibold mr-2 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors duration-150 hover:bg-yellow-400 hover:text-white active:bg-yellow-400 active:text-white"
                              style={{ marginRight: 8 }}
                              onClick={() => setFromAmount(fromBalance)}
                            >
                              Max
                            </button>
                          )}
                          <span className="text-xs text-gray-400">
                            Balance:{" "}
                            {connected
                              ? isLoadingBalance
                                ? "Loading..."
                                : fromBalance || "0.00"
                              : "0.00"}
                          </span>
                        </div>
                      </div>
                      <div
                        className="token-selector rounded-xl p-4"
                        ref={fromDropdownRef}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <Input
                              type="number"
                              placeholder="0"
                              value={fromAmount}
                              onChange={(e) => setFromAmount(e.target.value)}
                              className="bg-transparent border-none text-2xl font-bold text-white placeholder-gray-400 p-0 h-auto focus:ring-0"
                              disabled={!connected}
                            />
                            <div className="text-sm text-gray-400 mt-1">
                              ≈ $
                              {fromToken.symbol === "ADA" &&
                              toToken.symbol === "USDC" &&
                              realPrice !== "-"
                                ? (
                                    parseFloat(fromAmount || "0") *
                                    parseFloat(realPrice.replace("$", ""))
                                  ).toFixed(2)
                                : "0.00"}
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              setShowFromDropdown(!showFromDropdown)
                            }
                            className="swap-button-secondary flex items-center space-x-2 rounded-lg px-3 py-2 ml-4"
                          >
                            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden">
                              <img
                                src={fromToken.logoUrl || "/default-token.svg"}
                                alt={fromToken.symbol}
                                className="w-5 h-5 object-contain"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = "/default-token.svg";
                                }}
                              />
                            </div>
                            <span className="ml-2 font-semibold text-white">
                              {fromToken.symbol}
                            </span>
                            <ChevronDown className="w-4 h-4 ml-1 text-white" />
                          </button>
                        </div>
                      </div>

                      {/* Token Dropdown */}
                      {showFromDropdown && (
                        <div
                          ref={fromDropdownRef}
                          className="token-dropdown absolute top-full left-0 right-0 mt-2 rounded-xl z-[9999] max-h-[480px] overflow-y-auto bg-[#1b1f27] border border-gray-700 shadow-2xl"
                        >
                          <div className="sticky top-0 z-10 bg-[#1b1f27] p-3 border-b border-gray-800">
                            <Input
                              autoFocus
                              value={fromTokenSearch}
                              onChange={(e) => setFromTokenSearch(e.target.value)}
                              placeholder="Search token name or symbol"
                              className="bg-[#11141a] border border-gray-700 text-white placeholder-gray-500"
                            />
                          </div>
                          {filteredFromTokens.length > 0 ? (
                            filteredFromTokens.map((token) => (
                              <button
                                key={token.symbol}
                                onClick={() => {
                                  setFromToken(token);
                                  setShowFromDropdown(false);
                                }}
                                className="token-option w-full flex items-center justify-between p-3 first:rounded-t-xl last:rounded-b-xl hover:bg-gray-700 transition-colors"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden">
                                    <img
                                      src={token.logoUrl || "/default-token.svg"}
                                      alt={token.symbol}
                                      className="w-5 h-5 object-contain"
                                      onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.src = "/default-token.svg";
                                      }}
                                    />
                                  </div>
                                  <div className="text-left">
                                    <div className="text-white font-semibold">
                                      {token.symbol}
                                    </div>
                                    <div className="text-xs text-gray-400">
                                      {token.name}
                                    </div>
                                  </div>
                                </div>
                                  <div className="text-right">
                                  <div className="text-white text-sm font-medium">
                                    {connected
                                      ? (() => {
                                          const balance = tokenBalances[token.symbol];
                                          if (balance === undefined || balance === null) {
                                            return isLoadingBalance ? "Loading..." : "0.00";
                                          }
                                          // Format balance: remove trailing zeros but keep at least 2 decimal places
                                          const num = parseFloat(balance);
                                          if (isNaN(num)) return "0.00";
                                          return num.toFixed(6).replace(/\.?0+$/, "") || "0.00";
                                        })()
                                      : "0.00"}
                                  </div>
                                  <div className="text-xs text-gray-400">
                                    Balance
                                  </div>
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="p-4 text-center text-sm text-gray-400">
                              No tokens found
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Swap Button */}
                    <div className="flex justify-center">
                      <button
                        onClick={swapTokens}
                        className="swap-arrow p-3 rounded-full"
                      >
                        <ArrowUpDown className="w-5 h-5 text-black" />
                      </button>
                    </div>

                    {/* To Token */}
                    <div className="relative z-40" suppressHydrationWarning>
                      <div className="flex items-center justify-between mb-2" suppressHydrationWarning>
                        <label className="text-sm font-medium text-gray-300">
                          You receive
                        </label>
                        <span className="text-xs text-gray-400">
                          Balance:{" "}
                          {connected
                            ? isLoadingBalance
                              ? "Loading..."
                              : toBalance || "0.00"
                            : "0.00"}
                        </span>
                      </div>
                      <div
                        className="token-selector rounded-xl p-4"
                        ref={toDropdownRef}
                        suppressHydrationWarning
                      >
                        <div className="flex items-center justify-between" suppressHydrationWarning>
                          <div className="flex-1">
                            <div className="text-2xl font-bold text-white">
                              {bestQuote &&
                              toToken &&
                              fromAmount &&
                              ((realPrice &&
                                !isNaN(
                                  parseFloat(realPrice.replace("$", ""))
                                )) ||
                                (marketData && marketData.length > 0))
                                ? (() => {
                                    const amountA = parseFloat(fromAmount);
                                    // Ưu tiên realPrice nếu có, nếu không lấy từ marketData
                                    let P =
                                      realPrice &&
                                      !isNaN(
                                        parseFloat(realPrice.replace("$", ""))
                                      )
                                        ? parseFloat(realPrice.replace("$", ""))
                                        : null;
                                    if (!P && marketData) {
                                      // Tìm giá USD của fromToken trong marketData
                                      const pair = `${fromToken.symbol}/${toToken.symbol}`;
                                      const found = marketData.find(
                                        (row) => row.pair === pair
                                      );
                                      if (found && found.price) {
                                        P = parseFloat(
                                          found.price.replace("$", "")
                                        );
                                      }
                                    }
                                    if (!P)
                                      return parseFloat(
                                        bestQuote.outputAmount
                                      ).toFixed(6);
                                    const fee = bestQuote.fee
                                      ? parseFloat(bestQuote.fee) / 100
                                      : 0;
                                    const priceImpact = bestQuote.priceImpact
                                      ? parseFloat(bestQuote.priceImpact) / 100
                                      : 0;
                                    const amountB =
                                      amountA *
                                      P *
                                      (1 - fee) *
                                      (1 - priceImpact);
                                    return amountB.toFixed(6);
                                  })()
                                : bestQuote && toToken && bestQuote.outputAmount
                                ? parseFloat(bestQuote.outputAmount).toFixed(6)
                                : "0"}
                            </div>
                            <div className="text-sm text-gray-400 mt-1">
                              ≈ $
                              {bestQuote &&
                              toToken &&
                              fromAmount &&
                              ((realPrice &&
                                !isNaN(
                                  parseFloat(realPrice.replace("$", ""))
                                )) ||
                                (marketData && marketData.length > 0))
                                ? (() => {
                                    const amountA = parseFloat(fromAmount);
                                    let P =
                                      realPrice &&
                                      !isNaN(
                                        parseFloat(realPrice.replace("$", ""))
                                      )
                                        ? parseFloat(realPrice.replace("$", ""))
                                        : null;
                                    if (!P && marketData) {
                                      const pair = `${fromToken.symbol}/${toToken.symbol}`;
                                      const found = marketData.find(
                                        (row) => row.pair === pair
                                      );
                                      if (found && found.price) {
                                        P = parseFloat(
                                          found.price.replace("$", "")
                                        );
                                      }
                                    }
                                    if (!P)
                                      return parseFloat(
                                        bestQuote.outputAmount
                                      ).toFixed(2);
                                    const fee = bestQuote.fee
                                      ? parseFloat(bestQuote.fee) / 100
                                      : 0;
                                    const priceImpact = bestQuote.priceImpact
                                      ? parseFloat(bestQuote.priceImpact) / 100
                                      : 0;
                                    const amountB =
                                      amountA *
                                      P *
                                      (1 - fee) *
                                      (1 - priceImpact);
                                    return amountB.toFixed(2);
                                  })()
                                : bestQuote &&
                                  toToken &&
                                  bestQuote.outputAmount &&
                                  toToken.symbol === "USDC"
                                ? parseFloat(bestQuote.outputAmount).toFixed(2)
                                : "0.00"}
                            </div>
                          </div>
                          <button
                            onClick={() => setShowToDropdown(!showToDropdown)}
                            className="swap-button-secondary flex items-center space-x-2 rounded-lg px-3 py-2 ml-4"
                          >
                            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden">
                              <img
                                src={toToken.logoUrl || "/default-token.svg"}
                                alt={toToken.symbol}
                                className="w-5 h-5 object-contain"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = "/default-token.svg";
                                }}
                              />
                            </div>
                            <span className="ml-2 font-semibold text-white">
                              {toToken.symbol}
                            </span>
                            <ChevronDown className="w-4 h-4 ml-1 text-white" />
                          </button>
                        </div>
                      </div>

                      {/* Token Dropdown for "You receive" */}
                      {showToDropdown && (
                        <div
                          ref={toDropdownRef}
                          className="token-dropdown absolute top-full left-0 right-0 mt-2 rounded-xl z-[9999] max-h-[480px] overflow-y-auto bg-[#1b1f27] border border-gray-700 shadow-2xl"
                        >
                          <div className="sticky top-0 z-10 bg-[#1b1f27] p-3 border-b border-gray-800">
                            <Input
                              autoFocus
                              value={toTokenSearch}
                              onChange={(e) => setToTokenSearch(e.target.value)}
                              placeholder="Search token name or symbol"
                              className="bg-[#11141a] border border-gray-700 text-white placeholder-gray-500"
                            />
                          </div>
                          {filteredToTokens.length > 0 ? (
                            filteredToTokens.map((token) => (
                              <button
                                key={token.symbol}
                                onClick={() => {
                                  setToToken(token);
                                  setShowToDropdown(false);
                                }}
                                className="token-option w-full flex items-center justify-between p-3 first:rounded-t-xl last:rounded-b-xl hover:bg-gray-700 transition-colors"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden">
                                    <img
                                      src={token.logoUrl || "/default-token.svg"}
                                      alt={token.symbol}
                                      className="w-5 h-5 object-contain"
                                      onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.src = "/default-token.svg";
                                      }}
                                    />
                                  </div>
                                  <div className="text-left">
                                    <div className="text-white font-semibold">
                                      {token.symbol}
                                    </div>
                                    <div className="text-xs text-gray-400">
                                      {token.name}
                                    </div>
                                  </div>
                                </div>
                                  <div className="text-right">
                                  <div className="text-white text-sm font-medium">
                                    {connected
                                      ? (() => {
                                          const balance = tokenBalances[token.symbol];
                                          if (balance === undefined || balance === null) {
                                            return isLoadingBalance ? "Loading..." : "0.00";
                                          }
                                          // Format balance: remove trailing zeros but keep at least 2 decimal places
                                          const num = parseFloat(balance);
                                          if (isNaN(num)) return "0.00";
                                          return num.toFixed(6).replace(/\.?0+$/, "") || "0.00";
                                        })()
                                      : "0.00"}
                                  </div>
                                  <div className="text-xs text-gray-400">
                                    Balance
                                  </div>
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="p-4 text-center text-sm text-gray-400">
                              No tokens found
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Thanh thời gian refresh nằm giữa You receive và Compare DEX Quotes */}
                    {fromAmount && (
                      <div className="mt-4 mb-4 flex items-center gap-2">
                        <div className="flex-1" style={{ direction: "rtl" }}>
                          {/* Progress bar value: */}
                          <Progress
                            value={100 * (refreshTimerMs / REFRESH_INTERVAL_MS)}
                            className="h-2 bg-white [&_.bg-primary]:bg-yellow-500"
                          />
                          {/* Số giây hiển thị: */}
                          <div
                            className="text-xs text-gray-400 mt-1"
                            style={{ direction: "ltr" }}
                          >
                            Price will update in{" "}
                            {Math.floor(refreshTimerMs / 1000)}s
                          </div>
                        </div>
                        <button
                          className="ml-2 px-3 py-1 rounded bg-yellow-500 text-black text-xs font-semibold hover:bg-yellow-400 transition float-right"
                          onClick={() => {
                            fetchQuotes();
                            setRefreshTimerMs(REFRESH_INTERVAL_MS);
                          }}
                          title="Refresh quotes now"
                          disabled={
                            refreshTimerMs === REFRESH_INTERVAL_MS ||
                            isLoadingQuotes
                          }
                          style={{ minWidth: 70 }}
                        >
                          {isLoadingQuotes ? "Refreshing..." : "Refresh"}
                        </button>
                      </div>
                    )}

                    {/* Route Information */}
                    {(isLoadingQuotes || quotes.length > 0) && (
                      <div className="route-info rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-300 flex items-center">
                            <TrendingUp className="w-4 h-4 mr-1" />
                            Compare DEX Quotes
                          </span>
                          {bestQuote && (
                            <Badge className="swap-badge text-xs">
                              <Zap className="w-3 h-3 mr-1" />
                              Best: {getDexName(bestQuote)}
                            </Badge>
                          )}
                        </div>
                        {isLoadingQuotes ? (
                          <div className="swap-loading flex items-center space-x-2 p-2 rounded">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-400"></div>
                            <span className="text-sm text-gray-400">
                              Finding best route...
                            </span>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-xs text-left">
                              <thead>
                                <tr className="text-gray-400 border-b border-gray-700">
                                  <th className="py-1 pr-4 text-left w-32">
                                    DEX
                                  </th>
                                  <th className="py-1 pr-4 text-right">
                                    Output
                                  </th>
                                  <th className="py-1 pr-4 text-right">
                                    Fee (%)
                                  </th>
                                  <th className="py-1 pr-4 text-right">
                                    Price Impact
                                  </th>
                                  <th className="py-1 pr-4 text-left">Route</th>
                                  <th className="py-1 pr-4 text-center">
                                    Action
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {sortedQuotes.length === 0 ? (
                                  <tr>
                                    <td
                                      colSpan={6}
                                      className="text-center text-gray-400 py-4"
                                    >
                                      Không có DEX nào hỗ trợ swap cặp token này
                                      hoặc pool không tồn tại trên smart
                                      contract.
                                    </td>
                                  </tr>
                                ) : (
                                  sortedQuotes.map((q, idx) => {
                                    // Debug log cho từng row
                                    console.log(
                                      `🔍 DEBUG: Row ${idx}: ${q.dex} - ${
                                        q.outputAmount
                                      } - isFirst: ${idx === 0}`
                                    );
                                    return (
                                      <tr
                                        key={q.dex + q.outputAmount}
                                        className={
                                          idx === 0 ? "bg-yellow-900/20" : ""
                                        }
                                      >
                                        <td className="py-1 pr-4 font-semibold text-white text-left w-32">
                                          {getDexName(q)}
                                          {idx === 0 && (
                                            <span className="ml-2 text-yellow-400 font-bold">
                                              Best
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-1 pr-4 text-white text-right">
                                          {toToken &&
                                          fromAmount &&
                                          ((realPrice &&
                                            !isNaN(
                                              parseFloat(
                                                realPrice.replace("$", "")
                                              )
                                            )) ||
                                            (marketData &&
                                              marketData.length > 0))
                                            ? (() => {
                                                const amountA =
                                                  parseFloat(fromAmount);
                                                let P =
                                                  realPrice &&
                                                  !isNaN(
                                                    parseFloat(
                                                      realPrice.replace("$", "")
                                                    )
                                                  )
                                                    ? parseFloat(
                                                        realPrice.replace(
                                                          "$",
                                                          ""
                                                        )
                                                      )
                                                    : null;
                                                if (!P && marketData) {
                                                  const pair = `${fromToken.symbol}/${toToken.symbol}`;
                                                  const found = marketData.find(
                                                    (row) => row.pair === pair
                                                  );
                                                  if (found && found.price) {
                                                    P = parseFloat(
                                                      found.price.replace(
                                                        "$",
                                                        ""
                                                      )
                                                    );
                                                  }
                                                }
                                                if (!P)
                                                  return parseFloat(
                                                    q.outputAmount
                                                  ).toFixed(6);
                                                const fee = q.fee
                                                  ? parseFloat(q.fee) / 100
                                                  : 0;
                                                const priceImpact =
                                                  q.priceImpact
                                                    ? parseFloat(
                                                        q.priceImpact
                                                      ) / 100
                                                    : 0;
                                                const amountB =
                                                  amountA *
                                                  P *
                                                  (1 - fee) *
                                                  (1 - priceImpact);
                                                return amountB.toFixed(6);
                                              })()
                                            : q.outputAmount}
                                        </td>
                                        <td className="py-1 pr-4 text-white text-right">
                                          {q.fee}
                                        </td>
                                        <td className="py-1 pr-4 text-white text-right">
                                          {q.priceImpact}
                                        </td>
                                        <td className="py-1 pr-4 text-white text-left">
                                          {Array.isArray(q.route)
                                            ? q.route.join(" → ")
                                            : q.dex}
                                        </td>
                                        <td className="py-1 pr-4 text-center">
                                          <button
                                            onClick={() => executeSwapOnDex(q)}
                                            disabled={
                                              !connected ||
                                              !fromAmount ||
                                              Number.parseFloat(fromAmount) <=
                                                0 ||
                                              isSwapping ||
                                              Number.parseFloat(
                                                q.outputAmount
                                              ) <= 0 ||
                                              Number(fromBalance) <
                                                Number(fromAmount)
                                            }
                                            className="px-2 py-1 text-xs bg-yellow-500 text-black rounded hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                                            title={`Swap on ${getDexName(q)}`}
                                          >
                                            {isSwapping
                                              ? "Swapping..."
                                              : "Swap"}
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Swap Button */}
                    <Button
                      onClick={executeSwap}
                      disabled={
                        !connected ||
                        !fromAmount ||
                        Number.parseFloat(fromAmount) <= 0 ||
                        isSwapping ||
                        (swapMode === "cross-address" &&
                          (!receiverAddress ||
                            receiverAddress === RECEIVER_ADDRESS ||
                            receiverAddress.trim() === "")) ||
                        !bestQuote ||
                        Number.parseFloat(bestQuote.outputAmount) <= 0 ||
                        Number(fromBalance) < Number(fromAmount)
                      }
                      className="swap-execute-button w-full font-bold py-4 rounded-xl text-lg"
                    >
                      {isSwapping ? (
                        <div className="flex items-center justify-center">
                          <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                          {swapMode === "cross-address"
                            ? "Cross-Address Swapping..."
                            : "Swapping..."}
                        </div>
                      ) : !connected ? (
                        "Connect Cardano Wallet"
                      ) : !fromAmount || Number.parseFloat(fromAmount) <= 0 ? (
                        "Enter Amount"
                      ) : swapMode === "cross-address" &&
                        (!receiverAddress ||
                          receiverAddress === RECEIVER_ADDRESS ||
                          receiverAddress.trim() === "") ? (
                        "Add Receiver Address"
                      ) : swapMode === "cross-address" ? (
                        `Swap ${fromToken.symbol} → ${toToken.symbol} (Cross-Address)`
                      ) : (
                        `Swap ${fromToken.symbol} for ${toToken.symbol}`
                      )}
                    </Button>

                    {/* Cross-Address Info */}
                    {swapMode === "cross-address" &&
                      connected &&
                      fromAmount && (
                        <div className="cross-address-info mt-3 p-3 rounded-lg">
                          <div className="flex items-center space-x-2 mb-2">
                            <Users className="w-4 h-4" />
                            <span className="text-sm font-medium">
                              Cross-Address Swap
                            </span>
                          </div>
                          <div className="text-xs text-gray-300 space-y-1">
                            <div>
                              From:{" "}
                              {address
                                ? `${address.slice(0, 10)}...${address.slice(
                                    -6
                                  )}`
                                : "Add You Wallet First"}
                            </div>
                            <div>
                              To:{" "}
                              {receiverAddress === RECEIVER_ADDRESS
                                ? "Add Receiver Address First"
                                : receiverAddress
                                ? `${receiverAddress.slice(
                                    0,
                                    10
                                  )}...${receiverAddress.slice(-6)}`
                                : "Add Receiver Address First"}
                            </div>
                            <div>Using: Cardano DEX Aggregator</div>
                          </div>
                        </div>
                      )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Sidebar - Market Info */}
            <div className="hidden xl:block w-80" suppressHydrationWarning>
              {/* Market Overview */}
              <Card className="swap-card" suppressHydrationWarning>
                <CardContent className="p-4" suppressHydrationWarning>
                  <h3 className="text-white font-semibold mb-3" suppressHydrationWarning>
                    Market Overview
                  </h3>
                  <table className="w-full text-sm" suppressHydrationWarning>
                    <thead suppressHydrationWarning>
                      <tr suppressHydrationWarning>
                        <th className="text-left text-gray-400 font-normal" suppressHydrationWarning>
                          Pair
                        </th>
                        <th className="text-right text-gray-400 font-normal" suppressHydrationWarning>
                          Price
                        </th>
                        <th className="text-right text-gray-400 font-normal" suppressHydrationWarning>
                          24h Change
                        </th>
                      </tr>
                    </thead>
                    <tbody suppressHydrationWarning>
                      {marketData.map((row) => (
                        <tr
                          key={row.pair}
                          className="border-b border-gray-800 last:border-0"
                          suppressHydrationWarning
                        >
                          <td className="py-2 text-white" suppressHydrationWarning>{row.pair}</td>
                          <td className="py-2 text-right text-white" suppressHydrationWarning>
                            {row.price}
                          </td>
                          <td
                            className={`py-2 text-right font-semibold ${
                              row.positive ? "text-green-400" : "text-red-400"
                            }`}
                            suppressHydrationWarning
                          >
                            {row.change}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              <Card className="swap-card" suppressHydrationWarning>
                <CardContent className="p-4" suppressHydrationWarning>
                  <h3 className="text-white font-semibold mb-3" suppressHydrationWarning>
                    Platform Stats
                  </h3>
                  <div className="space-y-3" suppressHydrationWarning>
                    <div className="platform-stat flex justify-between" suppressHydrationWarning>
                      <span className="text-gray-400 text-sm" suppressHydrationWarning>24h Volume</span>
                      <span className="text-white font-medium" suppressHydrationWarning>$2.4M</span>
                    </div>
                    <div className="platform-stat flex justify-between" suppressHydrationWarning>
                      <span className="text-gray-400 text-sm" suppressHydrationWarning>
                        Total Liquidity
                      </span>
                      <span className="text-white font-medium" suppressHydrationWarning>$45.2M</span>
                    </div>
                    <div className="platform-stat flex justify-between" suppressHydrationWarning>
                      <span className="text-gray-400 text-sm" suppressHydrationWarning>
                        Active Pairs
                      </span>
                      <span className="text-white font-medium" suppressHydrationWarning>156</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Button - Only visible when user is logged in */}
      <ChatButton user={user} />

      {/* Debug Component - Only in development */}
    </div>
  );
}

