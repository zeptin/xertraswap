# AGENTS.md

Agent instructions for the Xertra monorepo — a DEX/AMM on Stratis EVM, forked from PancakeSwap v1.

## Repository Structure

Yarn 1.x workspaces monorepo. Node 20.

```
xertra/
├── interface/             # @xertra/interface — React swap UI (CRA + TypeScript)
├── contracts/             # @xertra/contracts — Solidity sources + Hardhat deploy scripts
├── packages/
│   ├── xertra-sdk/        # @xertra/sdk — Chain config, entities, pair address computation
│   └── xertra-uikit/      # @xertra/uikit — UI component library (forked PancakeSwap toolkit)
└── .github/workflows/     # CI/CD — deploy.yml (develop→testnet, main→mainnet)
```

## Build / Dev / Lint / Test Commands

All commands from repo root unless noted.

```bash
yarn install                  # Install all workspaces
yarn dev                      # Start dev server (delegates to interface)
yarn build                    # Production build
yarn lint                     # ESLint across interface
yarn test                     # Unit tests (interface, jest + jsdom)

# Node 17+ compatibility flags (often needed):
NODE_OPTIONS=--openssl-legacy-provider yarn dev
TSC_COMPILE_ON_ERROR=true yarn build

# SDK must be built before interface:
yarn workspace @xertra/sdk build

# Run a single test file:
yarn workspace @xertra/interface test --watchAll=false --testPathPattern="utils/prices"

# Run tests matching a describe/test name:
yarn workspace @xertra/interface test --watchAll=false -t "swap state"

# UIKit tests:
yarn workspace @xertra/uikit test
yarn workspace @xertra/uikit test --testPathPattern="button"

# Lint with autofix:
yarn workspace @xertra/interface lint:fix

# UIKit build (after modifying uikit source):
yarn workspace @xertra/uikit build

# Cypress integration tests (requires build first):
yarn workspace @xertra/interface integration-test
```

## Contracts

Smart contracts live in `contracts/` with their own `package.json` (npm, not yarn workspace).

```bash
cd contracts
npm install
npx hardhat compile

# Deploy full DEX stack to testnet:
npx hardhat run scripts/deploy-all.js --network auroria

# Individual deploys:
npx hardhat run scripts/deploy-factory.js --network auroria
FACTORY_ADDRESS=0x... WSTRAX_ADDRESS=0x... npx hardhat run scripts/deploy-router.js --network auroria
npx hardhat run scripts/deploy-multicall.js --network auroria
NAME=xUSD SYMBOL=xUSD SUPPLY=10000000 npx hardhat run scripts/deploy-token.js --network auroria
npx hardhat run scripts/deploy-faucet.js --network auroria
npx hardhat run scripts/setup-testnet-pools.js --network auroria

# Get init code hash (needed for SDK pair address computation):
npx hardhat run scripts/get-init-hash.js
```

Deployer key is stored encrypted via Hardhat vars (not `.env`):
```bash
cd contracts
npx hardhat vars set DEPLOYER_KEY   # paste key, encrypted at rest
```

**Important:** The INIT_CODE_PAIR_HASH in `PancakeLibrary.sol` must match what the Factory produces. If you recompile and the Pair bytecode changes (even just the Solidity metadata hash), the Router won't be able to find pairs. Always verify with `get-init-hash.js` after recompiling.

Contract source is bytecode-verified against mainnet (executable code matches; only Solidity metadata hash differs).

## Deployments & CI/CD

Two deployments, no matrix:
- **`develop` push** → builds with `REACT_APP_CHAIN_ID=205205` → deploys to Cloudflare Pages project `xertraswap-testnet`
- **`main` push** → builds with `REACT_APP_CHAIN_ID=105105` → deploys to Cloudflare Pages project `xertraswap`

| Environment | Domain | Chain | Pages Project |
|-------------|--------|-------|---------------|
| Production | straxswap.com | Mainnet (105105) | xertraswap |
| Development | auroria.straxswap.com | Testnet (205205) | xertraswap-testnet |

GitHub Secrets needed: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `WEB3AUTH_CLIENT_ID_PROD`, `WEB3AUTH_CLIENT_ID_DEV`.

## Stratis EVM Chain Info

| Network | Chain ID | RPC | Explorer |
|---------|----------|-----|----------|
| Mainnet | 105105 | https://rpc.stratisevm.com | https://explorer.xertra.com |
| Testnet (Auroria) | 205205 | https://auroria.rpc.stratisevm.com | https://auroria.explorer.xertra.com |

Native token: STRAX. Wrapped: WSTRAX.

### Mainnet Contracts

| Contract | Address | Deployer |
|----------|---------|----------|
| WSTRAX | `0xeA705D2DbD8DE7Dc70Db7B531D0F620d9CeE9d18` | |
| PancakeFactory | `0xDC29A634611914ed73261A71C8F20D828cA2c09F` | `0x1178b7CA31F1c039bFF63274c4C4f7829bAD04A6` |
| PancakeRouter | `0xE71d254C2F1430b597b53D83B3453d519F4C4564` | |
| Multicall2 | `0x23D1682b48124F9cBDF8A3a4e937759F9BB86c61` | |
| INIT_CODE_PAIR_HASH | `0xa70eeb9bb3b548bd3404057cd53405c892d49801acca673e77238beb06b75b15` | |

10 pairs on mainnet (use Factory `allPairs(i)` to enumerate).

### Testnet Contracts (Auroria — deployed March 6, 2026)

| Contract | Address |
|----------|---------|
| WSTRAX | `0x57402359Eb6f3aB02c19EA7B98F366f324b66Aae` |
| PancakeFactory | `0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2` |
| PancakeRouter | `0x83e88E09803FF8726A761ec25e91784872596fdB` |
| Multicall2 | `0xDC29A634611914ed73261A71C8F20D828cA2c09F` |
| INIT_CODE_PAIR_HASH | `0x6f59e2a4a56c0b6962ace9a1191d2cd9ff32be0669b90d36c663eadae954314b` |
| Faucet | `0x474E5228faF0130CfA3c9657a46de3dFA46316C9` |

**Test tokens:**
| Token | Address | Drip (per faucet claim) |
|-------|---------|------------------------|
| xUSD | `0xE71d254C2F1430b597b53D83B3453d519F4C4564` | 1,000 |
| xETH | `0xd16Cab1e481eF8401Bfd8fb3BaC42Ce2918e9ad2` | 1 |
| xBTC | `0xde05775bC57cD8447e3D9F0e9dC4712641cfAB15` | 0.01 |

Faucet also drips 5 STRAX. Cooldown: 1 hour. UI at `/#/faucet` (testnet only).

**Testnet pools:** xUSD/WSTRAX, xETH/WSTRAX, xBTC/WSTRAX, xUSD/xETH.

**Note:** Auroria testnet genesis was March 4, 2025. The old testnet contract addresses (Factory `0x23D1...`, Router `0x9cD6...`, WSTRAX `0x6f39...`) are from a previous chain that was wiped. They have no code on the current chain.

## Architecture Notes

### Wallet Integration (Web3Auth)

The app uses Web3Auth v9 modal exclusively (no direct MetaMask/WalletConnect connectors). State flows through `Web3AuthContext` (React context in `pages/Web3AuthContext.tsx`).

`useActiveWeb3React()` — the hook used by 85+ components — reads from `Web3AuthContext`, not from `@web3-react/core`. The old `@web3-react` providers are still in the dependency tree but not connected. Login/logout happens via `useWeb3Auth()` hook.

Default `chainId` is set from `REACT_APP_CHAIN_ID` so token lists and pools load before wallet connection.

### Pool Discovery

Pools are **not discovered on-chain**. They are statically listed in `interface/src/constants/pool/pancakeswap.json`. Each entry needs `pid`, `chainId`, `lpAddress`, `token` (address), and `quoteToken` (address). The app calls `getReserves()` on each LP contract for live data.

To add a new pool: create the pair on-chain via the Router, then add an entry to the JSON file.

Token list is similarly static: `interface/src/constants/token/xertra.json`.

### SDK

`@xertra/sdk` handles pair address computation via CREATE2. Key constants:
- `FACTORY_ADDRESS` — per-chain factory addresses
- `INIT_CODE_HASH` — per-chain pair init code hashes (changed to per-chain because testnet recompile produced different metadata)
- `WETH` — per-chain WSTRAX addresses

The SDK must be rebuilt (`yarn workspace @xertra/sdk build`) after modifying its source. The interface imports the built output.

## Code Style

### Formatting (Prettier)

- **No semicolons** in `interface/` (UIKit uses semicolons — separate fork convention)
- **Single quotes** in `interface/` (UIKit uses double quotes)
- **Print width:** 120 characters
- **Indentation:** 2 spaces
- Husky pre-commit runs `yarn format` automatically

### Imports

Absolute imports via `tsconfig.json` `baseUrl: "src"` — never use `../../` chains from interface source:

```ts
import { useActiveWeb3React } from 'hooks'         // absolute from src/
import { INITIAL_ALLOWED_SLIPPAGE } from 'constants'
import AppBody from '../AppBody'                    // relative only for siblings
```

**Order:** external packages → workspace packages (`@xertra/sdk`, `@xertra/uikit`) → absolute internal → relative.

### Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Component files | PascalCase dir + `index.tsx` | `pages/Swap/index.tsx` |
| Hook files | camelCase with `use` prefix | `useSwapCallback.ts` |
| Utility files | camelCase | `prices.ts`, `chunkArray.ts` |
| State modules | Feature dirs with `actions.ts`, `reducer.ts`, `hooks.ts` | `state/swap/` |
| Styled files | `styleds.tsx` (plural) | `components/swap/styleds.tsx` |
| Components | PascalCase | `ConfirmSwapModal` |
| Hooks/functions | camelCase | `useApproveCallback` |
| Constants | UPPER_SNAKE_CASE | `INITIAL_ALLOWED_SLIPPAGE` |
| Enums | PascalCase name, UPPER_SNAKE members | `enum Field { INPUT, OUTPUT }` |
| Interfaces | PascalCase | `SwapState`, `ModalProps` |

### Types

- Use `interface` for object shapes, `type` for unions and aliases
- `as const` on config/constant objects
- `readonly` on Redux state interface fields
- `React.FC<Props>` for component typing
- Explicit return types on exported hooks and utilities; infer locals
- `noImplicitAny: false` is set — `any` is tolerated but minimize usage

```ts
// interface for shapes
export interface SwapState {
  readonly independentField: Field
  readonly typedValue: string
}

// type for unions
type EstimatedSwapCall = SuccessfulCall | FailedCall

// as const for configs
export const CHAIN_IDS = { MAINNET: 105105, TESTNET: 205205 } as const
```

### Functions

- **Arrow functions** for React components
- **`function` declarations** for exported hooks and utility functions
- Callbacks inside components use `useCallback` with arrow syntax

```ts
// Component — arrow
const Swap = () => { ... }

// Hook — function declaration
export function useApproveCallback(...): [ApprovalState, () => Promise<void>] { ... }
```

### Exports

- **Default exports** for page components, reducers, providers
- **Named exports** for hooks, utilities, types, constants, actions
- Barrel `index.ts` files re-export from component directories

### Error Handling

- **Promise `.then/.catch` chains** are the dominant pattern (not async/await try/catch)
- **Early return guards** with `console.error` for null/undefined checks
- `console.log` is warned by ESLint — use `console.error`, `console.warn`, or `console.info`
- Check `error?.code === 4001` for user-rejected transactions
- Custom error classes in `utils/retry.ts`: `CancelledError`, `RetryableError`

```ts
tokenContract.approve(spender, amount)
  .then((response: TransactionResponse) => {
    addTransaction(response, { summary: '...' })
  })
  .catch((error: Error) => {
    console.error('Failed to approve token', error)
  })
```

### State Management

Redux Toolkit with feature-based organization. Each feature in `state/<name>/` has:
- `actions.ts` — `createAction` definitions
- `reducer.ts` — `createReducer` with builder pattern
- `hooks.ts` — typed selectors and dispatch hooks

### Styling

`styled-components` throughout. Theme via `ThemeProvider`. Access with `${({ theme }) => theme.colors.primary}`.

Design tokens: primary `#7168C0`, bg `#101112`, card `#1A1C1D`, font Inter, border-radius 8px.

## Testing Conventions

- Test files: `*.test.ts` / `*.test.tsx`
- Interface tests co-located with source; UIKit tests in `src/__tests__/`
- Use `describe`/`it` or `describe`/`test` (both acceptable)
- Assertions: `expect().toEqual()` for deep equality, `expect().toBe()` for strict
- UIKit uses `renderWithTheme` helper and inline snapshots
- Cypress E2E tests in `interface/cypress/integration/*.test.ts`

## Commit Conventions

Conventional Commits enforced by commitlint: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `test:`, `style:`, `perf:`, `ci:`, `build:`, `revert:`. Sentence-case subjects.

## Key Files Reference

- Chain config (single source of truth): `interface/src/config/chains.ts`
- SDK constants (factory, init hash, WSTRAX per chain): `packages/xertra-sdk/src/constants.ts`
- Token list: `interface/src/constants/token/xertra.json`
- Pool list: `interface/src/constants/pool/pancakeswap.json`
- Wallet hook: `interface/src/hooks/index.ts` → `useActiveWeb3React()` reads from `Web3AuthContext`
- Web3Auth context: `interface/src/pages/Web3AuthContext.tsx`
- Web3Auth hook: `interface/src/hooks/useWeb3Auth.ts`
- Menu config: `interface/src/components/Menu/config.ts`
- Theme: `interface/src/theme/xertraTheme.ts`, `interface/src/theme/xertra-design-tokens.ts`
- Token logos: `interface/public/images/coins/` (256x256 PNG)
- Contract addresses record: `contracts/Addresses.md`
- Deploy scripts: `contracts/scripts/`
