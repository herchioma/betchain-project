"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"

interface RewardAnimationProps {
  show: boolean
  onComplete: () => void
  type: "purchase" | "achievement" | "milestone"
  amount?: number
  title?: string
}

export function RewardAnimation({ show, onComplete, type, amount, title }: RewardAnimationProps) {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([])

  useEffect(() => {
    if (show) {
      // Generate particles
      const newParticles = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        x: Math.random() * 400,
        y: Math.random() * 400,
      }))
      setParticles(newParticles)

      // Auto-complete after animation
      const timer = setTimeout(onComplete, 3000)
      return () => clearTimeout(timer)
    }
  }, [show, onComplete])

  const getRewardContent = () => {
    switch (type) {
      case "purchase":
        return {
          icon: "🎉",
          title: "Purchase Successful!",
          subtitle: amount ? `${amount.toLocaleString()} BCT Tokens` : "Tokens Purchased",
          color: "text-secondary",
        }
      case "achievement":
        return {
          icon: "🏆",
          title: title || "Achievement Unlocked!",
          subtitle: "New badge earned",
          color: "text-primary",
        }
      case "milestone":
        return {
          icon: "⭐",
          title: "Milestone Reached!",
          subtitle: title || "Keep going!",
          color: "text-yellow-400",
        }
    }
  }

  const content = getRewardContent()

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
        >
          {/* Particles */}
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              initial={{ opacity: 0, scale: 0, x: 200, y: 200 }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0, 1, 0],
                x: particle.x,
                y: particle.y,
              }}
              transition={{
                duration: 2,
                delay: Math.random() * 0.5,
                ease: "easeOut",
              }}
              className="absolute w-2 h-2 bg-primary rounded-full"
            />
          ))}

          {/* Main Reward Display */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: "spring", damping: 15, stiffness: 300 }}
            className="bg-card border-border rounded-2xl p-8 text-center shadow-2xl glow-effect max-w-md mx-4"
          >
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 0.5, repeat: 2 }}
              className="text-6xl mb-4"
            >
              {content.icon}
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className={`text-2xl font-bold mb-2 ${content.color}`}
            >
              {content.title}
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-muted-foreground mb-6"
            >
              {content.subtitle}
            </motion.p>

            {/* Glowing BCT Token Animation */}
            {type === "purchase" && (
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  rotate: [0, 360],
                }}
                transition={{
                  duration: 2,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }}
                className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 glow-effect"
              >
                <span className="text-2xl font-bold text-primary">B</span>
              </motion.div>
            )}

            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ delay: 1, duration: 1 }}
              className="h-1 bg-gradient-to-r from-primary to-secondary rounded-full"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
