"use client"

import { useState, useEffect } from "react"
import { useAchievements } from "@/hooks/use-api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Star, Zap, Target, Users, Clock, TrendingUp } from "lucide-react"

interface AchievementUI {
  id: string
  title: string
  description: string
  icon: string
  category: "purchase" | "time" | "community" | "special"
  progress: number
  maxProgress: number
  unlocked: boolean
  unlockedAt?: Date
  rarity: "common" | "rare" | "epic" | "legendary"
}

export function Achievements() {
  const { data: apiData, loading } = useAchievements()
  const [achievements, setAchievements] = useState<AchievementUI[]>([])
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([])

  useEffect(() => {
    if (!apiData) return
    // Map backend (static) achievements to UI enriched placeholders
    const mapped: AchievementUI[] = apiData.achievements.map(a => ({
      id: a.id,
      title: a.title,
      description: a.description,
      icon: a.icon,
      category: 'purchase', // default category until backend supports
      progress: 0,
      maxProgress: 1,
      unlocked: false,
      rarity: 'common'
    }))
    setAchievements(mapped)
  }, [apiData])

  const getCategoryIcon = (category: AchievementUI["category"]) => {
    switch (category) {
      case "purchase":
        return <Target className="w-4 h-4" />
      case "time":
        return <Clock className="w-4 h-4" />
      case "community":
        return <Users className="w-4 h-4" />
      case "special":
        return <Zap className="w-4 h-4" />
    }
  }

  const getRarityColor = (rarity: AchievementUI["rarity"]) => {
    switch (rarity) {
      case "common":
        return "text-gray-400 border-gray-400/20"
      case "rare":
        return "text-blue-400 border-blue-400/20"
      case "epic":
        return "text-purple-400 border-purple-400/20"
      case "legendary":
        return "text-yellow-400 border-yellow-400/20"
    }
  }

  const getRarityBg = (rarity: AchievementUI["rarity"]) => {
    switch (rarity) {
      case "common":
        return "bg-gray-400/10"
      case "rare":
        return "bg-blue-400/10"
      case "epic":
        return "bg-purple-400/10"
      case "legendary":
        return "bg-yellow-400/10"
    }
  }

  const unlockedCount = achievements.filter((a) => a.unlocked).length
  const totalCount = achievements.length

  return (
    <div className="space-y-6">
      {/* Achievement Summary */}
      <Card className="bg-card border-border glow-effect">
        <CardHeader>
          <CardTitle className="text-lg text-foreground flex items-center">
            <Star className="w-5 h-5 mr-2 text-primary" />
            Achievements ({unlockedCount}/{totalCount}) {loading && <span className='text-xs ml-2 text-muted-foreground'>(Loading...)</span>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Progress value={(unlockedCount / totalCount) * 100} className="h-2" />
          <p className="text-sm text-muted-foreground mt-2">
            Complete challenges to unlock exclusive badges and rewards
          </p>
        </CardContent>
      </Card>

      {/* Achievement Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {achievements.map((achievement) => (
          <Card
            key={achievement.id}
            className={`border transition-all duration-300 ${
              achievement.unlocked
                ? `bg-card ${getRarityColor(achievement.rarity)} glow-effect`
                : "bg-muted/20 border-border opacity-75"
            } ${newlyUnlocked.includes(achievement.id) ? "animate-pulse scale-105" : ""}`}
          >
            <CardContent className="p-4">
              <div className="flex items-start space-x-3">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl ${
                    achievement.unlocked ? getRarityBg(achievement.rarity) : "bg-muted/30"
                  }`}
                >
                  {achievement.unlocked ? achievement.icon : "🔒"}
                </div>

                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h3
                      className={`font-semibold ${achievement.unlocked ? "text-foreground" : "text-muted-foreground"}`}
                    >
                      {achievement.title}
                    </h3>
                    <Badge variant="outline" className={`text-xs ${getRarityColor(achievement.rarity)}`}>
                      {achievement.rarity}
                    </Badge>
                  </div>

                  <p
                    className={`text-sm mb-2 ${achievement.unlocked ? "text-muted-foreground" : "text-muted-foreground/70"}`}
                  >
                    {achievement.description}
                  </p>

                  {!achievement.unlocked && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="text-foreground">
                          {achievement.progress}/{achievement.maxProgress}
                        </span>
                      </div>
                      <Progress value={(achievement.progress / achievement.maxProgress) * 100} className="h-1" />
                    </div>
                  )}

                  {achievement.unlocked && achievement.unlockedAt && (
                    <div className="flex items-center space-x-2 text-xs text-secondary">
                      <span>Unlocked {achievement.unlockedAt.toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center space-y-1">
                  {getCategoryIcon(achievement.category)}
                  {achievement.unlocked && <TrendingUp className="w-3 h-3 text-secondary" />}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Achievement Categories */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { category: "purchase", label: "Purchase", count: 2 },
              { category: "time", label: "Time-based", count: 2 },
              { category: "community", label: "Community", count: 1 },
              { category: "special", label: "Special", count: 1 },
            ].map((cat) => (
              <div key={cat.category} className="text-center p-3 bg-muted/20 rounded-lg border border-border">
                <div className="flex justify-center mb-2">
                  {getCategoryIcon(cat.category as AchievementUI["category"])}
                </div>
                <p className="text-sm font-medium text-foreground">{cat.label}</p>
                <p className="text-xs text-muted-foreground">{cat.count} achievements</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
