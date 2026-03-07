# Read-Only Provider Refactor

## Problem

The app assumes a wallet is always connected. Everything flows through `library` (Web3Provider) from `Web3AuthContext`. Without a wallet, `library` is undefined → multicall returns null → reserves never load → pools show loading forever → token balances blank → swap quotes unavailable.

Current band-aid: cast `JsonRpcProvider` as `Web3Provider` in App.tsx. This lies at the type level — `JsonRpcProvider` has no `getSigner()`, so any write path that doesn't guard on `account` will crash.

## Architecture

Split the provider into two concerns:

1. **`provider`** — always available, read-only `JsonRpcProvider` from public RPC. Used for all chain reads (multicall, reserves, balances, block number, ENS, token lists).

2. **`signer`** — only available when wallet is connected. `Web3Provider.getSigner()`. Used for write operations (swap, approve, add/remove liquidity, faucet claim).

## Call Sites (42 files use Web3AuthContext)

### Read-only (need `provider`, not `signer`) — 30 files

These only read chain state. They work with `JsonRpcProvider`:

| File | Uses | Purpose |
|------|------|---------|
| `useContract.ts` | library | Creates Contract instances for reads |
| `state/multicall/updater.tsx` | chainId, library | Batches getReserves/balanceOf calls |
| `state/multicall/hooks.ts` | chainId | Selects results |
| `state/application/updater.ts` | chainId, library | Block number listener |
| `state/application/hooks.ts` | chainId | Reads block number |
| `state/lists/updater.ts` | library | Triggers list fetch interval |
| `state/transactions/updater.tsx` | chainId, library | Checks tx confirmations |
| `state/wallet/hooks.ts` | (via multicall) | Token balances |
| `state/swap/hooks.ts` | chainId | Swap state selectors |
| `state/burn/hooks.ts` | chainId | Burn state selectors |
| `state/mint/hooks.ts` | chainId | Mint state selectors |
| `state/user/hooks.tsx` | chainId | User preferences |
| `state/transactions/hooks.tsx` | chainId | Transaction selectors |
| `hooks/Tokens.ts` | chainId | Token lookups |
| `hooks/Trades.ts` | chainId | Trade routing |
| `hooks/usePools.ts` | chainId | Pool list filtering |
| `hooks/useFetchListCallback.ts` | chainId, library | ENS resolution for lists |
| `hooks/index.ts` | account, chainId, library | useActiveWeb3React shim |
| `data/Reserves.ts` | (via multicall) | Pair reserves |
| `components/SearchModal/*` | chainId | Token search/list |
| `components/CurrencyInputPanel` | account | Show balance |
| `components/AddressInputPanel` | chainId | ENS lookup |
| `components/PositionCard` | chainId | LP display |
| `components/Menu` | account | Show wallet button |
| `components/Popups/TransactionPopup` | chainId | Explorer links |
| `pages/Pool` | account | User LP positions |
| `pages/Pools` | chainId | All pools list |
| `pages/PoolDetails` | account, chainId | Pool detail view |
| `pages/PoolFinder` | account | Find pools |
| `pages/Swap` | chainId | Swap UI |

### Write operations (need `signer`) — 6 files

These send transactions. They need `library.getSigner()`:

| File | Operation |
|------|-----------|
| `hooks/useSwapCallback.ts` | Execute swap via Router |
| `hooks/useApproveCallback.ts` | ERC20 approve |
| `hooks/useWrapCallback.ts` | WSTRAX wrap/unwrap |
| `pages/AddLiquidity/index.tsx` | Add liquidity via Router |
| `pages/RemoveLiquidity/index.tsx` | Remove liquidity via Router |
| `pages/Faucet/index.tsx` | Faucet claim |

## Plan

### Step 1: Add `readOnlyProvider` to Web3AuthContext

```ts
interface Web3AuthContextState {
  account: string | undefined
  chainId: number
  provider: JsonRpcProvider          // always available
  signer: Signer | undefined         // only when wallet connected
  // keep library for backward compat during migration
  library: Web3Provider | JsonRpcProvider
  // setters...
}
```

In `App.tsx`, create the `JsonRpcProvider` once on mount. When wallet connects, `library` becomes the `Web3Provider`. When disconnected, `library` falls back to `JsonRpcProvider`.

`chainId` becomes `number` (not `number | undefined`) — always defaults from `REACT_APP_CHAIN_ID`.

### Step 2: Fix `useContract` to use provider for reads

```ts
function useContract(address, ABI, withSignerIfPossible = true) {
  const { provider, signer, account } = useContext(Web3AuthContext)
  return useMemo(() => {
    if (!address || !ABI) return null
    const signerOrProvider = withSignerIfPossible && signer ? signer : provider
    return new Contract(address, ABI, signerOrProvider)
  }, [address, ABI, provider, signer, withSignerIfPossible])
}
```

This single change fixes multicall, reserves, balances, and every read-only contract call.

### Step 3: Fix block number listener

`state/application/updater.ts` subscribes to `library.on('block', ...)`. `JsonRpcProvider` supports this via polling. Verify it works — may need to set `provider.pollingInterval`.

### Step 4: Fix write operations

The 6 write files already guard with `if (!library || !account)`. Change them to:
```ts
const { signer } = useContext(Web3AuthContext)
if (!signer || !account) return
```

### Step 5: Fix `useActiveWeb3React` shim

```ts
export function useActiveWeb3React() {
  const { account, chainId, provider, signer } = useContext(Web3AuthContext)
  return {
    account: account ?? null,
    chainId,
    library: signer ?? provider,  // prefer signer when available
    active: !!account,
    // ... noop stubs
  }
}
```

### Step 6: Remove `as unknown as Web3Provider` cast from App.tsx

The types are now honest. `provider` is `JsonRpcProvider`, `signer` is `Signer | undefined`.

## Execution Order

1. **Step 1 + 2 + 3** together — this is the core change. ~4 files modified. Test: pools load without wallet.
2. **Step 4** — update 6 write files. Test: swap, add/remove liquidity, faucet claim still work with wallet.
3. **Step 5 + 6** — cleanup. Test: full regression.

Each step is independently deployable. Step 1+2+3 is the one that matters.

## What This Doesn't Fix

- Web3Auth modal auto-opening on page load (separate UX issue)
- MetaMask error not being caught (error handling in useWeb3Auth)
- `@web3-react` still in dependency tree (separate cleanup)
- Suggested pools section showing mainnet bridge tokens on testnet (data issue)
