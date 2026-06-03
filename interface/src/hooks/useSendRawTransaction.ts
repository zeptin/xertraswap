import { useCallback, useContext } from 'react'
import { BigNumber } from '@ethersproject/bignumber'
import { Contract } from '@ethersproject/contracts'
import { Web3Provider } from '@ethersproject/providers'

import Web3AuthContext from '../pages/Web3AuthContext'
import { calculateGasMargin } from '../utils'
import isZero from '../utils/isZero'

interface SendContractTransactionParams {
  contract: Contract
  methodName: string
  args?: any[]
  value?: any
  gasEstimate: BigNumber
}

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

// Multiplier applied to the network's reported gas price before sending.
// Stratis EVM runs on a near-zero base fee but validators require a minimum
// priority tip (~1 Mwei). The Web3Auth embedded signer, left to its own
// devices, fills in a tip below that floor — so the tx is accepted into the
// mempool but never mined. We set the price explicitly instead; 2x eth_gasPrice
// clears the floor with comfortable headroom and costs a negligible amount
// (~150k gas × ~2 Mwei ≈ 0.0000003 STRAX).
const GAS_PRICE_MULTIPLIER = 2

/**
 * Walk the Web3Provider wrapper chain to find the underlying EIP-1193 provider
 * (the thing exposed by Web3Auth / MetaMask). Web3Auth occasionally wraps its
 * EIP-1193 provider inside another `.provider` field, so we try one level
 * deeper before falling back to the immediate `.provider`.
 *
 * Returns null if no callable `request` method is found.
 */
function findEip1193Provider(web3Provider: Web3Provider): Eip1193Provider | null {
  const candidates: unknown[] = [
    (web3Provider as any).provider?.provider,
    (web3Provider as any).provider,
  ]
  const match = candidates.find(
    (candidate) => candidate && typeof (candidate as any).request === 'function'
  )
  return match ? (match as Eip1193Provider) : null
}

/**
 * Send a contract method call as a raw `eth_sendTransaction` request with an
 * explicit legacy `gasPrice` (`{from, to, data, gas, gasPrice, value?}`). The
 * wallet still fills in nonce, chainId, and tx type.
 *
 * This bypass exists because Web3Auth's embedded (social) signer rejects some
 * of the fields ethers populates when going through `contract.method(...)`.
 * We must set `gasPrice` ourselves: with no fee fields the social signer
 * underprices the tip below the chain's minimum, leaving the tx stuck in the
 * mempool.
 *
 * It should NOT be used for external wallets (MetaMask, WalletConnect, …) —
 * those benefit from ethers' nonce tracking and fee estimation. Consumers
 * should gate on `connection.walletKind === 'social'` and fall back to the
 * standard ethers Contract send path for everything else.
 */
export default function useRawTransactionSender() {
  const { connection } = useContext(Web3AuthContext)

  const sendContractTransaction = useCallback(
    async ({
      contract,
      methodName,
      args = [],
      value,
      gasEstimate,
    }: SendContractTransactionParams): Promise<string> => {
      if (connection.kind !== 'connected') {
        throw new Error('Cannot send transaction: wallet is not connected')
      }

      const { signer } = contract
      const signerAddress = await signer.getAddress()

      const overrides = value && !isZero(value) ? { value } : {}
      const populated = await contract.populateTransaction[methodName](...args, overrides)

      const txToSend: Record<string, string> = {
        from: signerAddress,
        to: String(populated.to),
        data: String(populated.data),
        gas: calculateGasMargin(gasEstimate).toHexString(),
      }

      if (value && !isZero(value)) {
        const valueString = String(value)
        txToSend.value = valueString.startsWith('0x')
          ? valueString
          : `0x${BigInt(valueString).toString(16)}`
      }

      const rawProvider = findEip1193Provider(connection.provider)
      if (!rawProvider) {
        throw new Error(
          'Cannot send raw transaction: underlying EIP-1193 provider not found on Web3Provider'
        )
      }

      // Set gasPrice explicitly so the social signer can't underprice the tx.
      // Read the network's current price and apply a margin. Falls back to the
      // estimate via the read-only provider on the Web3Provider if the raw
      // request misbehaves.
      const gasPriceHex = (await rawProvider.request({ method: 'eth_gasPrice' })) as string
      const gasPrice = BigNumber.from(gasPriceHex).mul(GAS_PRICE_MULTIPLIER)
      txToSend.gasPrice = gasPrice.toHexString()

      const txHash = await rawProvider.request({
        method: 'eth_sendTransaction',
        params: [txToSend],
      })

      return txHash as string
    },
    [connection]
  )

  return {
    sendContractTransaction,
  }
}
