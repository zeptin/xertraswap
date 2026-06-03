import { createContext } from 'react'
import { Web3Provider, JsonRpcProvider, JsonRpcSigner } from '@ethersproject/providers'
import { getCurrentRpcUrl, getCurrentChainId } from 'config/chains'
import type { WalletKind } from '../connectors/Web3AuthConnector'

// Read-only provider — always available, created once
const READ_ONLY_PROVIDER = new JsonRpcProvider(getCurrentRpcUrl(), getCurrentChainId())

// --- Connection state: discriminated union ---

export type ConnectionState =
  | {
      kind: 'disconnected'
      provider: JsonRpcProvider
      chainId: number
    }
  | {
      kind: 'connected'
      provider: Web3Provider
      signer: JsonRpcSigner
      account: string
      chainId: number
      // 'social' = Web3Auth embedded signer (Gmail etc.) — needs the raw
      // eth_sendTransaction workaround. 'external' = MetaMask/WC/Coinbase —
      // uses the standard ethers Contract send path.
      walletKind: WalletKind
    }

const INITIAL_STATE: ConnectionState = {
  kind: 'disconnected',
  provider: READ_ONLY_PROVIDER,
  chainId: getCurrentChainId(),
}

// --- Context ---

export interface Web3AuthContextState {
  connection: ConnectionState
  connect: (provider: Web3Provider, account: string, chainId: number, walletKind: WalletKind) => void
  disconnect: () => void
  switchChain: (chainId: number) => void

  // Convenience accessors — derived from connection, no independent state
  account: string | undefined
  chainId: number
  library: Web3Provider | JsonRpcProvider
  expectedChainId: number
  isWrongNetwork: boolean
}

const defaultState: Web3AuthContextState = {
  connection: INITIAL_STATE,
  connect: () => undefined,
  disconnect: () => undefined,
  switchChain: () => undefined,
  account: undefined,
  chainId: getCurrentChainId(),
  library: READ_ONLY_PROVIDER,
  expectedChainId: getCurrentChainId(),
  isWrongNetwork: false,
}

const Web3AuthContext = createContext<Web3AuthContextState>(defaultState)
export default Web3AuthContext

export { READ_ONLY_PROVIDER, INITIAL_STATE }
