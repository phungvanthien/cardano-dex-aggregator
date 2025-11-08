import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "@/app/globals.css"
import { CardanoWalletProvider } from "@/components/wallet/cardano-wallet-context"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Dexonic Dex Aggregator - The Future of DeFi Trading",
  description: "Experience the best rates across multiple Cardano DEXs including Minswap. Powered by Dexonic Dex Aggregator.",
  generator: 'v0.dev',
  icons: [
    { rel: "icon", url: "/favicon.svg", type: "image/svg+xml" }
  ]
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <div suppressHydrationWarning>
          <CardanoWalletProvider>
            {children}
          </CardanoWalletProvider>
        </div>
      </body>
    </html>
  )
}
