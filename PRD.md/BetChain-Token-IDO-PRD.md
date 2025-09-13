# BetChain Token & IDO Product Requirements Document (PRD)

Version: 1.0  
Date: 2025-09-10  
Status: Draft

---
## 1. Overview
BetChain is launching an ERC-20 utility token (BCT) and a simple Initial DEX Offering (IDO) smart contract for public sale. This PRD translates the current on-chain implementation into product-level requirements, identifies behavioral guarantees, constraints, gaps, risks, and recommended enhancements.

## 2. Objectives
- Enable a time-bound token sale accepting native chain currency (e.g., ETH).
- Allow participants to purchase BCT at a fixed price during the sale window.
- Permit post-sale token claiming (pull model) to reduce reentrancy risk.
- Provide owner (project) controls: pause, update price, adjust sale window (before start), withdraw raised funds, reclaim unsold tokens.

## 3. Out of Scope (Current Implementation)
- Vesting / cliff schedules.
- Whitelisting / KYC / per-wallet limits.
- Soft cap or refund logic.
- Multi-currency payment support (only native asset).
- Dynamic pricing curves / tiers.
- On-chain metadata / governance hooks.
- Upgradeability (contracts are not proxy-based).

## 4. Stakeholders
- Project Owner (contract owner)
- Treasury (beneficiary address for raised funds)
- Public Participants (buyers)
- Auditors / Security Reviewers
- Exchanges / Aggregators

## 5. User Personas & Needs
| Persona | Need | Why |
|---------|------|-----|
| Retail Buyer | Predictable purchase & later claim | Fair access |
| Owner | Configure sale & retrieve proceeds | Capital formation |
| Treasury Ops | Receive funds securely | Fund usage |
| Auditor | Clear invariants | Risk assessment |

## 6. Functional Requirements
### 6.1 Token (BCToken)
- Standard: ERC-20 (OpenZeppelin `ERC20`)
- Name: "BetChain Token"; Symbol: `BCT`; Decimals: 18 (inherited default)
- Supply: Minted once at deployment to deployer: `initialSupply * 10^decimals`
- Ownership: `Ownable` (OpenZeppelin). Deployer is owner. No mint/burn beyond constructor. Fixed supply thereafter.

### 6.2 IDO Contract (`IDO`)
| Feature | Requirement | Implementation Details |
|---------|-------------|------------------------|
| Token Binding | Immutable reference to ERC20 | Set in constructor; `tokenDecimals` cached |
| Pricing | Fixed price in wei per whole token (10^decimals units) | `tokenPriceWei` adjustable by owner anytime (risk: fairness) |
| Supply for Sale | Declared upfront: `tokensForSale` | Must manually fund contract with at least `tokensForSale` units | 
| Time Window | Start & end timestamps | Owner can update only before sale start |
| Pause Control | Emergency pause | `isPaused` flag toggled by owner |
| Purchase | Payable function `buy()` or via `receive`/`fallback` | Allocates tokens based on `(msg.value * 10^decimals)/price` |
| Allocation Tracking | Per-buyer ledger | `allocatedTokens` + `contributions` mappings |
| Claim | After `endTime` only | Transfers allocated tokens; zeroes allocation |
| Fund Withdrawal | After sale end | Owner withdraws all native balance to `treasury` |
| Unsold Withdrawal | After sale end | Calculates `unsold = tokensForSale - tokensSold` and transfers unsold tokens |
| Rescue Non-Sale Tokens | Owner can recover unrelated ERC20 | Blocked for the sale token |
| Funding Tokens | Owner can push tokens via `fundTokens(amount)` | Uses `safeTransferFrom` |
| Auto-Purchase | Direct ETH sends trigger `buy()` | Convenience |

### 6.3 Calculations
- Tokens allocated = floor division `(msg.value * 10^decimals) / tokenPriceWei`.
- Remainder ETH (below next token) is retained by contract (implicit slippage). No refund of dust.

### 6.4 Invariants (Intended)
- `tokensSold <= tokensForSale`.
- `allocatedTokens[user] == 0` after successful claim.
- `contract.token.balanceOf(this) >= tokensForSale - (claimed + unsoldWithdrawn)` after funding.
- No token leaves contract before claim or unsold withdrawal (except rescue of unrelated tokens).

### 6.5 Failure / Revert Conditions (Key)
| Function | Revert Cases |
|----------|--------------|
| buy | zero value; outside window; paused; no tokens left; contract underfunded; allocation too small for price |
| claim | before end; no allocation |
| withdrawFunds | before end; no balance |
| withdrawUnsoldTokens | before end; no unsold; zero addr |
| setSaleWindow | called after start; invalid times |
| setTokenPrice | zero price |
| fundTokens | zero amount |
| rescueERC20 | trying to rescue sale token; zero target addr |

## 7. Non-Functional Requirements
| Category | Current State | Target / Notes |
|----------|---------------|----------------|
| Security | Uses OpenZeppelin libs & ReentrancyGuard | Add audit, fuzz tests |
| Gas | Simple linear operations | Could cache `10^decimals` as constant |
| Scalability | O(user purchases) storage growth | Acceptable for IDO scale |
| Upgradeability | None | If needed: future proxy migration plan |
| Observability | Events emitted for key actions | Consider `PriceUpdated`, `SaleWindowUpdated` events |

## 8. Events (Current vs Recommended)
Current: `Purchased`, `Claimed`, `WithdrawFunds`, `WithdrawUnsold`, `Pause`.  
Recommended additions: `PriceUpdated(uint256)`, `SaleWindowUpdated(uint256 start,uint256 end)`, `TreasuryUpdated(address)`.

## 9. Smart Contract Surface
### 9.1 Public / External Functions (IDO)
- `buy()` payable
- `claim()`
- `withdrawFunds()` owner
- `withdrawUnsoldTokens(address to)` owner
- `setPause(bool)` owner
- `setTokenPrice(uint256)` owner
- `setSaleWindow(uint256,uint256)` owner
- `setTreasury(address)` owner
- `fundTokens(uint256)` owner
- `rescueERC20(address,address,uint256)` owner
- `receive()` / `fallback()` payable => `buy()`

### 9.2 State Variables (Key)
- Immutable: `token`, `tokenDecimals`
- Configurable: `treasury`, `tokenPriceWei`, `tokensForSale`, `startTime`, `endTime`, `isPaused`
- Dynamic: `tokensSold`, `contributions[user]`, `allocatedTokens[user]`

## 10. State Machine (Sale Lifecycle)
1. Pre-Funding: Contract deployed (owner must fund tokens).  
2. Pre-Start: Owner may adjust window & price; may pause/unpause.  
3. Active (time window && !paused): Users call `buy()`; allocations accumulate.  
4. Ended (timestamp > endTime): Users claim; owner withdraws funds & unsold tokens.  
5. Post-Sale: No further buys; claims continue until all allocations withdrawn.

## 11. Edge Cases & Considerations
| Case | Behavior | Risk / Note |
|------|----------|-------------|
| Undersupplied token funding | Purchases revert when balance check fails | Owner must ensure full funding early |
| Excess tokens sent | `withdrawUnsoldTokens` only sends declared unsold (bounded by contract balance) | Safe but leftover beyond `tokensForSale` stuck unless adjust variable not possible |
| Price updated mid-sale | Future buyers use new price | Potential fairness issue; consider price freeze once started |
| Buyer sends ETH producing <1 token | Reverts | UX friction; could allow fractional accounting or refund dust |
| Paused during active sale | Reverts new buys; claims still blocked until end anyway | Acceptable |
| Rounding down | Dust accumulates in contract with no withdrawal path except owner withdraw funds (belongs to owner) | Clarify in T&C |
| No soft cap met scenario | No refund logic | Might need extension |
| Malicious treasury address | Funds sent to wrong address | Owner must validate before setting |

## 12. Security Assessment (Initial)
| Threat | Mitigation | Residual Risk |
|--------|-----------|---------------|
| Reentrancy in `claim` | `nonReentrant`, trusted token assumed | If token is malicious, could still misbehave |
| Owner abuse (price change) | Transparent events (missing now) | Add event & optional lock |
| Underfunded sale | Balance check in `buy` | Late discovery frustrates users |
| Timestamp manipulation | Miners can skew seconds | Acceptable for long windows |
| Stuck unrelated ERC20 | `rescueERC20` included | Cannot rescue BCT if mistaken overfund beyond tokensForSale |
| DOS on claim (large gas) | Single transfer only | Low risk |

## 13. KPIs / Success Metrics
- Total participation addresses.
- % of tokens sold vs allocated for sale.
- Average contribution per participant.
- Claim completion rate within 7 days post-sale.
- Failure rate (reverted transactions) below X%.

## 14. Operational Runbook (High-Level)
1. Deploy `BCToken` with total supply.
2. Decide sale allocation: set `tokensForSale` and transfer that amount to IDO contract via `fundTokens` (owner must approve first if adapting logic; current implementation uses direct `safeTransferFrom` requiring allowance; or send tokens manually then adjust process — NOTE: current `fundTokens` pulls tokens but does NOT increment `tokensForSale`).
3. Deploy `IDO` with parameters (token address, treasury, price, supply, start/end times). (NOTE: `fundTokens` does not change `tokensForSale`, so constructor `tokensForSale` must match planned sale amount.)
4. Verify funding: `token.balanceOf(ido) >= tokensForSale`.
5. Announce sale and monitor events.
6. After end: owner calls `withdrawFunds()`; participants claim via `claim()`.
7. Owner retrieves unsold via `withdrawUnsoldTokens`.

## 15. Gaps vs Desired Feature Set
| Desired Feature | Current | Gap Priority |
|-----------------|---------|--------------|
| Whitelist / KYC | No | Medium |
| Vesting / Locked Claims | No | High (if strategic) |
| Per-wallet min/max caps | No | High for fairness |
| Soft cap & refund | No | Medium |
| Tiered pricing | No | Medium |
| Fractional token allocation (less rounding loss) | No | Low |
| Event coverage for config changes | Partial | Low |
| Price freeze after start | No | Medium |
| Admin multisig requirement | No | High (security) |
| Sale status view helper | No | Low |

## 16. Recommended Enhancements (Technical)
1. Add `PriceUpdated`, `SaleWindowUpdated`, `TreasuryUpdated` events.  
2. Freeze ability to change price & window after sale start.  
3. Add per-address min/max contribution constraints.  
4. Introduce soft cap and conditional refund if unmet.  
5. Optional vesting: replace direct claim with vesting schedule mapping (cliff + linear).  
6. Allow fractional tokens by tracking high-precision contributions and distributing leftover proportionally at claim (complex).  
7. Convert `tokensForSale` to mutable (increase only before start) with event.  
8. Add `view` helper: `getUserInfo(address)` returning (contribution, allocation, claimable, saleState).  
9. Enforce funding check before opening (e.g., `start()` function).  
10. Integrate multisig (e.g., Gnosis Safe) as owner or use timelock.

## 17. Assumptions
- Network: EVM-compatible (>= Solidity 0.8.19 runtime features).  
- Token decimals remain constant.  
- Treasury address is EOAs or secure contract.  
- Sale window is sufficiently long to mitigate timestamp manipulation.  
- Participants accept rounding down.

## 18. Open Questions
1. Is there a target vesting requirement for team/early buyers?  
2. Any regulatory constraints requiring KYC gating?  
3. Should unsold tokens be burned instead of reclaimed?  
4. Is price intended to be mutable mid-sale or should it lock?  
5. Marketing requirement for a cap per wallet?  
6. Need multi-chain deployment?  
7. Should fractional allocations be supported (pro-rata) for final block oversubscription?  
8. Do we need a metadata endpoint / API alignment?  
9. Should dust ETH be reclaimable by buyers or auto-refunded?  

## 19. Acceptance Criteria (Current Scope)
- Deploying both contracts succeeds with no compiler warnings (OpenZeppelin audited base).  
- Users can buy during active window and are blocked outside it.  
- Pausing prevents purchases.  
- Claims only succeed after `endTime`.  
- Owner can withdraw funds & unsold tokens only after sale end.  
- Rounding behavior documented (no refund of fractional remainder).  
- All critical functions emit events (present + recommended additions tracked for v1.1).  

## 20. Appendix
### 20.1 Contract Risk Summary (High-Level)
- Centralization: Owner can change price anytime (fairness).  
- Trust: Must trust owner to fund tokens before user participation.  
- Economic: No protections against sudden price change pre-purchase.  

### 20.2 Suggested Test Matrix (Outline)
| Category | Test |
|----------|------|
| Purchase | Single buy; multiple buys accumulate allocation |
| Timing | Before start revert; during success; after end revert |
| Pause | Pause blocks buy; unpause restores |
| Claim | Double claim blocked; claim after pause allowed |
| Funding | Underfunded purchase reverts |
| Price Change | Purchases reflect new rate |
| Unsold Withdrawal | Only unsold; cannot withdraw early |
| Rescue | Rescue unrelated ERC20 works; cannot rescue sale token |
| Events | All actions emit expected events |

---
End of Document.
