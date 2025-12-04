/**
 * Ztarknet Client for Frontend
 *
 * Handles direct blockchain reads from the frontend
 */

import { RpcProvider, Contract } from 'starknet';

// Contract ABIs
const WZEC_ABI = [
  {
    name: 'balance_of',
    type: 'function',
    inputs: [{ name: 'account', type: 'core::starknet::contract_address::ContractAddress' }],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
  {
    name: 'total_supply',
    type: 'function',
    inputs: [],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
];

const VAULT_ABI = [
  {
    name: 'balance_of',
    type: 'function',
    inputs: [{ name: 'account', type: 'core::starknet::contract_address::ContractAddress' }],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
  {
    name: 'total_assets',
    type: 'function',
    inputs: [],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
  {
    name: 'total_supply',
    type: 'function',
    inputs: [],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
  {
    name: 'convert_to_assets',
    type: 'function',
    inputs: [{ name: 'shares', type: 'core::integer::u256' }],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
];

interface ZtarknetClient {
  provider: RpcProvider;
  wzecContract: Contract | null;
  vaultContract: Contract | null;
  getWZECBalance: (address: string) => Promise<bigint>;
  getVaultShares: (address: string) => Promise<bigint>;
}

let clientInstance: ZtarknetClient | null = null;

/**
 * Get or create Ztarknet client
 */
export async function getZtarknetService(): Promise<ZtarknetClient | null> {
  if (clientInstance) return clientInstance;

  try {
    const rpcUrl =
      process.env.NEXT_PUBLIC_ZTARKNET_RPC_URL ||
      'https://ztarknet-madara.d.karnot.xyz';

    const provider = new RpcProvider({ nodeUrl: rpcUrl });

    // Try to get chain ID to verify connection
    await provider.getChainId();

    // Initialize contracts if addresses provided
    const wzecAddress = process.env.NEXT_PUBLIC_WZEC_ADDRESS;
    const vaultAddress = process.env.NEXT_PUBLIC_VAULT_ADDRESS;

    const wzecContract = wzecAddress
      ? new Contract(WZEC_ABI, wzecAddress, provider)
      : null;

    const vaultContract = vaultAddress
      ? new Contract(VAULT_ABI, vaultAddress, provider)
      : null;

    clientInstance = {
      provider,
      wzecContract,
      vaultContract,

      async getWZECBalance(address: string): Promise<bigint> {
        if (!wzecContract) return 0n;
        try {
          const result = await wzecContract.balance_of(address);
          return parseU256(result);
        } catch {
          return 0n;
        }
      },

      async getVaultShares(address: string): Promise<bigint> {
        if (!vaultContract) return 0n;
        try {
          const result = await vaultContract.balance_of(address);
          return parseU256(result);
        } catch {
          return 0n;
        }
      },
    };

    return clientInstance;
  } catch (error) {
    console.warn('[ZTARKNET-CLIENT] Initialization failed:', error);
    return null;
  }
}

/**
 * Parse u256 from contract result
 */
function parseU256(result: unknown): bigint {
  if (typeof result === 'bigint') return result;
  if (typeof result === 'number') return BigInt(result);
  if (typeof result === 'string') return BigInt(result);
  if (typeof result === 'object' && result !== null) {
    if ('low' in result && 'high' in result) {
      const obj = result as { low: bigint | string; high: bigint | string };
      return BigInt(obj.low) + (BigInt(obj.high) << 128n);
    }
  }
  return 0n;
}

