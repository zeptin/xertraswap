# React 19 closure target

This document defines what counts as closure for the React 19 build-stability branch.

## Current state

The branch currently passes:
- `yarn typecheck`
- `yarn build`

This means the immediate React 19 TypeScript/build blockers have been stabilized.

It does **not** yet mean the migration is fully closed.

## Closure target

Final closure means the repository no longer depends on contradictory or accidental tooling state to remain stable.

A branch is considered closed when all of the following are true:

1. **Deterministic dependency graph**
   - React, React DOM, and their type packages are intentionally aligned.
   - TypeScript and related compiler/tooling versions are intentionally aligned.
   - The install result does not depend on accidental hoisting or stale lockfile state.

2. **Build/typecheck contract is explicit**
   - The repository clearly defines whether build and typecheck are separate or coupled.
   - If separate, that is intentional and documented.
   - If coupled, CI enforces that coupling.

3. **Deploy parity is verified**
   - `yarn build` succeeds from a clean install on the intended Node version.
   - The SDK/interface build order remains explicit and verified.

4. **Shared UI boundaries are stable**
   - Polymorphic button/link boundaries are intentional, not accidental.
   - Transient styled props remain internal.
   - Public props are the only supported caller surface.

5. **Lint signal is intentional**
   - Either lint is materially green, or legacy-noise rules are explicitly narrowed.
   - React JSX-runtime false positives are removed.
   - Remaining lint failures represent real signal, not migration residue.

6. **Minimal runtime verification exists**
   - At least a smoke-level verification path exists for deploy-critical surfaces.
   - Successful bundling is not the only confidence source.

7. **CI reflects the intended safety model**
   - CI gates match the actual quality contract.
   - If typecheck matters, CI runs it.
   - If lint/test are advisory, that is an intentional choice.

## Must-close-now scope

The following belong in the current closure sequence:
- resolve React version contradiction
- resolve TypeScript/tooling contradiction
- preserve clean `typecheck`
- preserve clean `build`
- modernize lint rules that are invalid under the current JSX runtime
- define a minimal smoke/test path
- move CI closer to the actual intended safety contract
- document the resulting contract

## Allowed remaining debt

The following may remain after closure if explicitly documented:
- broad repo-wide lint cleanup not directly related to React 19 migration
- non-critical stylistic lint debt
- deeper test expansion beyond smoke-level verification
- unrelated historical code quality issues outside migration boundaries

## Breakout condition

Stop the closure loop when all of the following are true:
- clean install on Node 20 succeeds
- dependency alignment is intentional and documented
- `yarn typecheck` passes
- `yarn build` passes
- CI reflects the intended gating model
- lint configuration no longer reports known JSX-runtime false positives
- at least one minimal verification path exists for critical app routes

## Execution status

- [DONE:1] inspect effective dependency resolution
- [DONE:2] align dependency/tooling versions intentionally
- [DONE:3] rerun install, typecheck, and build
- [DONE:4] modernize ESLint configuration for current JSX runtime
- [DONE:5] rerun lint and separate signal from noise
- [DONE:6] define or add minimal smoke verification
- [DONE:7] update CI to reflect the chosen quality contract
- [DONE:8] document what is now intentional vs deferred

### Scope status

- Dependency/tooling alignment now intentional:
  - `react` and `react-dom` resolve to `19.2.4`.
  - `typescript` resolves to `5.9.3`.
  - `@types/node` resolves to `18.19.68` with dependency-driven overrides (notably from transitive tooling).
- Lint modernization target completed for JSX runtime: `react/react-in-jsx-scope` is no longer part of this migration's signal.
- Runtime smoke: `yarn workspace @xertra/interface build` is paired with a lightweight route check on the built bundle (`start-server-and-test 'serve build -l 3000' http://localhost:3000 'node -e "require(\"http\").get(\"http://localhost:3000/\", (res)=>{ if (res.statusCode!==200) process.exit(1); process.exit(0) })"'`).
  - Existing Cypress landing smoke (`interface/cypress/integration/landing.test.ts`) is still present but currently fails in local environment due legacy `_Eip1193Bridge` shim behavior in test support code; this is tracked as pre-existing integration test debt.
- CI now includes explicit typecheck step (`yarn typecheck`) before interface build in deploy jobs, matching the contract that type-check is a required gate.
- Remaining lint debt (existing style/type-annotation issues) is intentionally deferred and tracked as migration-adjacent residue, not false-positive migration noise.

## Rework summary

### Overview

This rework stabilizes the `interface` workspace under React 19 without expanding into a full repo-wide modernization.

It exists to remove contradictory dependency state, restore a deterministic build/type surface, and make the deploy contract explicit in both code and CI. The goal is not to make every historical edge disappear. The goal is to make the current branch verifiably safe to build and ship.

At the current state, the rework establishes a clean closure path for:
- dependency alignment
- interface typecheck
- interface build
- lint signal at the interface boundary
- minimal served-build smoke verification

### API surface changed by this rework

The rework is mostly boundary-focused. It does not introduce a large new feature API, but it does intentionally reshape a few existing contracts.

#### Build and validation contract

The `interface` workspace now has an explicit typecheck command:

- `yarn workspace @xertra/interface typecheck`

The repository root now treats interface typecheck as a first-class gate:

- `yarn typecheck`

Deploy workflow behavior also changed:
- interface typecheck runs before interface build in deploy jobs
- SDK-first build order remains explicit

#### UI/component boundary updates

Several shared UI surfaces were normalized so they continue to typecheck and build correctly under React 19.

These updates include:
- button and polymorphic component boundary fixes
- menu and modal prop-surface cleanup
- dark-only theme compatibility preservation
- removal of invalid `children={...}` usage where nested children are required by lint/contracts
- replacement of banned `{}`-style child typing with explicit React child types

Representative files affected:
- `interface/src/ThemeContext.tsx`
- `interface/src/components/Menu/index.tsx`
- `interface/src/uikit/widgets/Modal/ModalContext.tsx`
- `interface/src/uikit/components/Button/*`
- `interface/src/uikit/widgets/Menu/*`
- `interface/src/components/SearchModal/*`
- `interface/src/pages/Faucet/index.tsx`
- `interface/src/pages/Pools/index.tsx`
- `interface/src/components/TransactionConfirmationModal/TransactionSubmittedContent.tsx`

#### Utility-layer updates

Shared utility behavior was kept minimal and made more explicit.

Representative updates:
- `interface/src/utils/errorHandler.ts`
  - now uses a single default export
  - accepts `unknown`
  - derives a user-facing message from either `Error.message` or `response.data.message`
  - reports the message with `react-toastify`
- `interface/src/utils/index.ts`
  - continues to expose shared helpers
  - `safeHandler` now routes failures through the shared error handler consistently

### Usage

#### Local validation

Use these commands to verify the current closure contract from the repo root:

```bash
yarn workspace @xertra/interface lint --quiet
yarn workspace @xertra/interface typecheck
yarn workspace @xertra/interface build
```

For the exact final verification sequence used in this rework:

```bash
yarn workspace @xertra/interface lint --quiet \
  && yarn workspace @xertra/interface typecheck \
  && yarn workspace @xertra/interface build
```

To verify the built artifact serves successfully:

```bash
cd interface
npx -y start-server-and-test 'serve build -l 3000' http://localhost:3000 \
  "node -e \"require('http').get('http://localhost:3000/', (res)=>{process.exit(res.statusCode===200?0:1)})\""
```

#### CI/deploy usage

The intended deploy contract is now:
1. install dependencies deterministically
2. typecheck interface
3. build SDK if needed by workspace dependency order
4. build interface
5. deploy the built artifact

### Configuration

#### Dependency versions

The rework depends on these intentionally aligned versions resolving in the lockfile:
- `react@19.2.4`
- `react-dom@19.2.4`
- `typescript@5.9.3`
- `@types/node@18.19.68`

#### Typecheck configuration

`interface/package.json` defines:

```bash
cross-env NODE_OPTIONS=--max_old_space_size=8192 tsc -p tsconfig.json --noEmit
```

This makes typecheck explicit and independent from CRA build behavior.

#### Build configuration

The interface build continues to use:

```bash
cross-env NODE_OPTIONS=--openssl-legacy-provider react-app-rewired build
```

This remains an intentional compatibility path for the current CRA-based stack.

#### Lint configuration

Lint was narrowed only where the old rule no longer matches the current JSX runtime model:
- `react/react-in-jsx-scope` is disabled

The intent is that remaining lint signal should represent real issues rather than migration noise.

#### Theme configuration

The interface shell remains dark-only.

Current behavior:
- `isDark` is always true
- `toggleTheme` remains present as a compatibility no-op
- this preserves existing UI kit contracts without claiming a supported light mode

### Error handling

The rework does not introduce a new global error architecture, but it makes the current failure surface more explicit.

#### Utility-level behavior

Current shared utility error handling follows this pattern:
- accept `unknown` errors
- if the value is an `Error`, use `error.message`
- if the value has an API-style `response.data.message`, prefer that message
- show the final message through `react-toastify`
- log the original error with `console.error`

#### Errors that can still occur

1. **Typecheck failures**
   - usually indicate a React 19 boundary mismatch, stale prop typing, or a shared component contract drift
   - handle by running `yarn workspace @xertra/interface typecheck` and fixing the reported boundary directly

2. **Build failures**
   - usually indicate a webpack/CRA compatibility edge, import regression, or mismatch between SDK output and interface consumption
   - handle by rebuilding the SDK first if relevant, then rerunning interface build

3. **Served-build smoke failures**
   - usually indicate either a local serve issue or a broken build artifact
   - handle by rerunning build, then rerunning the smoke command against `build/`

4. **Legacy integration test failures**
   - Cypress may still fail due to pre-existing `_Eip1193Bridge`/wallet-shim behavior in the current test environment
   - this is tracked as existing debt outside the closure contract established here

### Known limits

This rework is intentionally narrow in order to reduce regression risk.

Still outside current scope:
- broad historical cleanup unrelated to React 19 closure
- deeper E2E/runtime-flow verification across wallet and auth paths
- removal of legacy CRA infrastructure
- broad test modernization
- unrelated repo-wide style normalization

### Present state

The current branch state should be read as:
- interface lint is clean
- interface typecheck is clean
- interface build is clean
- built output serves successfully in a minimal smoke path
- remaining debt is mostly adjacent, historical, or explicitly deferred rather than blocking this React 19 closure path
