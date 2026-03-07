# Xertra — What Actually Matters

## Done ✓

- [x] **PR#7 updated.** Description rewritten with full changelog: contracts, testnet, discriminated union, wallet lifecycle, CI/CD.
- [x] **Discriminated union for connection state.** `ConnectionState = 'connected' | 'disconnected'`. Illegal states unrepresentable. 5 setters → 3 transitions.
- [x] **All write operations type-safe.** Swap, add/remove liquidity, faucet — all guard on `connection.kind` then destructure typed signer/account.
- [x] **Provider events.** `chainChanged`, `accountsChanged`, `disconnect` wired in Web3ReactManager.
- [x] **Login/logout error handling.** User rejections silently ignored, real errors show toast, logout always clears state.
- [x] **Lint clean.** 0 errors, 14 pre-existing warnings from original fork.
- [x] **Faucet read-only provider.** Anonymous visitors see drip amounts via `JsonRpcProvider` — no wallet needed.
- [x] **Builds clean on both chains.** Testnet (205205) and mainnet (105105) verified.

## Today

- [ ] **Rotate deployer key.** It was exposed in a session log. 52 STRAX is nothing — `feeToSetter` authority over the mainnet Factory is everything. Generate new key, transfer ownership, move funds, update hardhat vars.

- [ ] **Set key and seed testnet.**
  ```bash
  cd contracts
  npx hardhat vars set DEPLOYER_KEY
  npx hardhat run scripts/seed-activity.js --network auroria
  ```
  Until this runs, the testnet is 4 empty pools with zero activity.

- [ ] **Verify contracts on Auroria explorer.** Unverified contracts look like scams.
  ```bash
  npx hardhat verify --network auroria 0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2 0x1178b7CA31F1c039bFF63274c4C4f7829bAD04A6
  npx hardhat verify --network auroria 0x83e88E09803FF8726A761ec25e91784872596fdB 0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2 0x57402359Eb6f3aB02c19EA7B98F366f324b66Aae
  npx hardhat verify --network auroria 0xDC29A634611914ed73261A71C8F20D828cA2c09F
  npx hardhat verify --network auroria 0x474E5228faF0130CfA3c9657a46de3dFA46316C9
  ```

## This Week

- [ ] **End-to-end testnet smoke test.** Connect → faucet claim → swap → add liquidity → remove liquidity. Through the UI, not scripts.

- [ ] **Merge PR#7 to main.** Deploy to production (straxswap.com). Mainnet contracts already deployed — this ships the interface upgrades.

- [ ] **Talk to teammate.** Point them at updated README and `contracts/Addresses.md`. Make sure they know `useActiveWeb3React` is a shim now — don't build new features on `@web3-react`. Their 3 issues (MetaMask events, login/logout errors, transaction modal) are all addressed.

## When It's Time

- [ ] **Remove `@web3-react` entirely.** Two wallet systems coexist. Every future wallet bug has two possible sources. The longer this stays, the worse it gets.

- [ ] **Production Web3Auth client ID.** `sapphire_mainnet` key needs to be registered for `straxswap.com` and added to GitHub secrets.

- [ ] **Token logos for xUSD, xETH, xBTC.** Testnet tokens show blank icons.
