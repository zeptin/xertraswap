# Xertra — Action Plan

## Immediate (do now)

- [ ] **Set deployer key and seed testnet activity**
  ```bash
  cd contracts
  npx hardhat vars set DEPLOYER_KEY
  npx hardhat run scripts/seed-activity.js --network auroria
  ```

- [ ] **Verify contracts on Auroria explorer**
  ```bash
  cd contracts
  npx hardhat verify --network auroria 0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2 0x1178b7CA31F1c039bFF63274c4C4f7829bAD04A6
  npx hardhat verify --network auroria 0x83e88E09803FF8726A761ec25e91784872596fdB 0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2 0x57402359Eb6f3aB02c19EA7B98F366f324b66Aae
  npx hardhat verify --network auroria 0xDC29A634611914ed73261A71C8F20D828cA2c09F
  npx hardhat verify --network auroria 0x474E5228faF0130CfA3c9657a46de3dFA46316C9
  ```

- [ ] **Add 6 missing mainnet pools to pool list**
  Pairs exist on-chain but aren't shown in the UI:
  - GPT-DAI (`0x9d99...`)
  - GPT-WSTRAX (`0xbba7...`)
  - DAI-WSTRAX (`0x06ab...`)
  - rSTRAX-WSTRAX (`0xfdfd...`)
  - d2Sol-USDC (`0x28e7...`)
  - t1Sol-USDC (`0x3743...`)

- [ ] **Update PR#7** — close and reopen or update description to cover everything since the original PR (contracts workspace, testnet deploy, faucet, CI simplification, key management)

## This week

- [ ] **End-to-end testnet smoke test** — connect wallet → claim faucet → swap xUSD→STRAX → add liquidity → remove liquidity. Verify each step works through the UI.

- [ ] **Faucet: add read-only provider fallback** — currently requires wallet connection to show drip amounts. Should use `new ethers.providers.JsonRpcProvider(RPC_URL)` for anonymous visitors.

- [ ] **Rotate deployer key** — the old key was exposed in session history. Transfer Factory `feeToSetter` ownership on mainnet, move funds to new wallet, update hardhat vars.

- [ ] **Teammate handoff** — share the updated README and point them at:
  - `contracts/Addresses.md` for all deployed addresses
  - `contracts/scripts/` for deploy/seed tooling
  - Their open issues: MetaMask event listeners (#2), login/logout error handling (#3)

## Backlog

- [ ] **Remove `@web3-react` dependency** — `useActiveWeb3React` is a shim now. Clean up the old imports, remove `useEagerConnect`, `useInactiveListener`, and the `@web3-react/core` package entirely.

- [ ] **On-chain pool discovery** — replace static `pancakeswap.json` with Factory `PairCreated` event indexing, so new pools appear automatically.

- [ ] **Production Web3Auth client ID** — `WEB3AUTH_CLIENT_ID_PROD` GitHub secret needs the correct `sapphire_mainnet` key registered for `straxswap.com`.

- [ ] **Token logos for test tokens** — xUSD, xETH, xBTC have no logo images. Add placeholder PNGs to `interface/public/images/coins/`.
