# Xertra — What Actually Matters

## Today

- [ ] **Seed testnet activity.**
  ```bash
  cd contracts
  npx hardhat vars set DEPLOYER_KEY
  npx hardhat run scripts/seed-activity.js --network auroria
  ```
  4 pools exist but have minimal liquidity from deploy. Need realistic swap history.

- [ ] **Verify contracts on Auroria explorer.** Unverified contracts look like scams.
  ```bash
  npx hardhat verify --network auroria 0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2 0x1178b7CA31F1c039bFF63274c4C4f7829bAD04A6
  npx hardhat verify --network auroria 0x83e88E09803FF8726A761ec25e91784872596fdB 0xfbC6220786AE5B4c86C3F49c3bD013939186C1f2 0x57402359Eb6f3aB02c19EA7B98F366f324b66Aae
  npx hardhat verify --network auroria 0xDC29A634611914ed73261A71C8F20D828cA2c09F
  npx hardhat verify --network auroria 0x474E5228faF0130CfA3c9657a46de3dFA46316C9
  ```

## This Week

- [ ] **End-to-end testnet smoke test.** Connect wallet → faucet claim → swap → add liquidity → remove liquidity. Through the UI.

- [ ] **Merge PR#7 to main.** Ships everything to production (straxswap.com).

- [ ] **Production Web3Auth client ID.** Register `sapphire_mainnet` key for `straxswap.com`, add to GitHub secrets as `WEB3AUTH_CLIENT_ID_PROD`.

- [ ] **Token logos for xUSD, xETH, xBTC.** 256×256 PNG in `interface/public/images/coins/`. Testnet tokens currently show ❓.
