import { z } from 'zod'

export const purchaseInputSchema = z.object({
  wallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/,'Invalid address'),
  ethAmount: z.string().regex(/^(0|[0-9]*\.?[0-9]+)$/,'Invalid amount'),
})

export type PurchaseInput = z.infer<typeof purchaseInputSchema>

export const purchaseConfirmSchema = z.object({
  wallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/,'Invalid address'),
  txHash: z.string().regex(/^0x([A-Fa-f0-9]{64})$/,'Invalid tx hash'),
  ethAmount: z.string().regex(/^(0|[0-9]*\.?[0-9]+)$/,'Invalid amount'),
})

export type PurchaseConfirmInput = z.infer<typeof purchaseConfirmSchema>

export const claimConfirmSchema = z.object({
  wallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/,'Invalid address'),
  txHash: z.string().regex(/^0x([A-Fa-f0-9]{64})$/,'Invalid tx hash'),
  amount: z.string().regex(/^(0|[0-9]*\.?[0-9]+)$/,'Invalid amount').optional(), // optional human amount for UI; not trusted
})

export type ClaimConfirmInput = z.infer<typeof claimConfirmSchema>
