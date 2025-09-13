import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Web3Provider } from "@/components/web3-provider"
import { RealTimeProvider } from "@/components/real-time-context"
import { Suspense } from "react"
import "./globals.css"

export const metadata: Metadata = {
  title: "BetChain IDO - Buy BCT Tokens",
  description: "Join the BetChain revolution. Buy BCT tokens in our exclusive IDO.",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={<div>Loading...</div>}>
          <RealTimeProvider>
            <Web3Provider>{children}</Web3Provider>
          </RealTimeProvider>
        </Suspense>
        <Analytics />
      </body>
    </html>
  )
}
