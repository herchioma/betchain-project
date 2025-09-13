import { describe, it, expect } from 'vitest'
import { GET } from '@/app/api/config/route'

describe('/api/config', () => {
  it('returns expected shape', async () => {
    const res = await GET()
    // @ts-ignore NextResponse.json() returns a Response
    const data = await res.json()
    expect(data).toHaveProperty('chainId')
    expect(data).toHaveProperty('tokenAddress')
    expect(data).toHaveProperty('idoAddress')
    expect(typeof data.tokenPriceEth).toBe('number')
  })
})
