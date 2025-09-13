import { WalletConnectButton } from "@/components/wallet-connect-button"
import { SaleOverviewPanel } from "@/components/sale-overview-panel"
import { TokenPurchasePanel } from "@/components/token-purchase-panel"
import { UserDashboard } from "@/components/user-dashboard"
import { ClaimPanel } from "@/components/claim-panel"
import { Leaderboard } from "@/components/gamification/leaderboard"
import { Achievements } from "@/components/gamification/achievements"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center glow-effect">
                <span className="text-primary-foreground font-bold text-lg">B</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">BetChain IDO</h1>
                <p className="text-sm text-muted-foreground">Buy BCT Tokens</p>
              </div>
            </div>

            <WalletConnectButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-foreground mb-4 text-balance">
            Join the Future of <span className="text-primary glow-effect">Blockchain Gaming</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
            Participate in BetChain's exclusive IDO and be part of the next-generation social betting platform powered
            by blockchain technology.
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 bg-card border-border">
            <TabsTrigger
              value="overview"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              IDO Overview
            </TabsTrigger>
            <TabsTrigger
              value="purchase"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Buy Tokens
            </TabsTrigger>
            <TabsTrigger
              value="dashboard"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              My Dashboard
            </TabsTrigger>
            <TabsTrigger
              value="claim"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Claim
            </TabsTrigger>
            <TabsTrigger
              value="leaderboard"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Leaderboard
            </TabsTrigger>
            <TabsTrigger
              value="achievements"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Achievements
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <SaleOverviewPanel />
          </TabsContent>

          <TabsContent value="purchase" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <TokenPurchasePanel />
              </div>

              {/* Quick Stats Sidebar */}
              <div className="space-y-4">
                <Card className="bg-card border-border glow-effect">
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-foreground mb-3">Quick Purchase</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">0.1 ETH</span>
                        <span className="text-foreground">≈ 2,857 BCT</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">0.5 ETH</span>
                        <span className="text-foreground">≈ 14,286 BCT</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">1.0 ETH</span>
                        <span className="text-foreground">≈ 28,571 BCT</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-foreground mb-3">Benefits</h3>
                    <ul className="text-sm text-muted-foreground space-y-2">
                      <li className="flex items-center">
                        <span className="text-secondary mr-2">✓</span>
                        Early access to platform
                      </li>
                      <li className="flex items-center">
                        <span className="text-secondary mr-2">✓</span>
                        Governance voting rights
                      </li>
                      <li className="flex items-center">
                        <span className="text-secondary mr-2">✓</span>
                        Reduced betting fees
                      </li>
                      <li className="flex items-center">
                        <span className="text-secondary mr-2">✓</span>
                        Exclusive tournaments
                      </li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="dashboard" className="space-y-6">
            <UserDashboard />
          </TabsContent>

          <TabsContent value="claim" className="space-y-6">
            <div className="max-w-xl mx-auto w-full">
              <ClaimPanel />
            </div>
          </TabsContent>

          <TabsContent value="leaderboard" className="space-y-6">
            <Leaderboard />
          </TabsContent>

          <TabsContent value="achievements" className="space-y-6">
            <Achievements />
          </TabsContent>
        </Tabs>

        {/* Community Links */}
        <Card className="bg-card border-border mt-8">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-4 text-center">Join Our Community</h3>
            <div className="flex justify-center space-x-4">
              <a
                href="https://twitter.com/betchain"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded-lg border border-primary/20 transition-colors"
              >
                <span className="text-primary">🐦</span>
                <span className="text-foreground">Twitter</span>
              </a>
              <a
                href="https://discord.gg/betchain"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 bg-secondary/10 hover:bg-secondary/20 px-4 py-2 rounded-lg border border-secondary/20 transition-colors"
              >
                <span className="text-secondary">💬</span>
                <span className="text-foreground">Discord</span>
              </a>
              <a
                href="https://t.me/betchain"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 bg-primary/10 hover:bg-primary/20 px-4 py-2 rounded-lg border border-primary/20 transition-colors"
              >
                <span className="text-primary">📱</span>
                <span className="text-foreground">Telegram</span>
              </a>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
