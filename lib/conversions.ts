// Common conversion helpers to keep consistent formatting

export function weiToEthString(wei: bigint, decimals = 18): string {
  const denom = 10n ** BigInt(decimals)
  const whole = wei / denom
  const frac = wei % denom
  if (frac === 0n) return whole.toString()
  // show up to 6 decimals trimmed
  const fracStr = (frac + denom).toString().slice(1).replace(/0+$/,'').slice(0,6)
  return `${whole.toString()}.${fracStr}`
}

export function parseEthToWei(input: string): bigint {
  if (!/^\d*(?:\.\d+)?$/.test(input)) throw new Error('Invalid ETH amount format')
  if (input === '' ) throw new Error('Empty amount')
  const [whole, frac=''] = input.split('.')
  const fracPadded = (frac + '0'.repeat(18)).slice(0,18)
  return BigInt(whole || '0') * 10n**18n + BigInt(fracPadded)
}

export function formatTokenAmount(raw: bigint, decimals = 18): string {
  return weiToEthString(raw, decimals)
}
