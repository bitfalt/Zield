/**
 * Ztarknet Service - REAL Implementation
 *
 * Handles real interactions with Ztarknet blockchain:
 * - Connect to Ztarknet Madara RPC
 * - Deploy/interact with wZEC contract
 * - Deploy/interact with Vault contract
 * - Mint/burn tokens for bridge operations
 */

import { RpcProvider, Account, Contract, CallData, stark, hash, num } from 'starknet';

// Contract ABIs (simplified for the essential functions)
const WZEC_ABI = [
  {
    name: 'mint',
    type: 'function',
    inputs: [
      { name: 'to', type: 'core::starknet::contract_address::ContractAddress' },
      { name: 'amount', type: 'core::integer::u256' },
      { name: 'bridge_nonce', type: 'core::felt252' },
    ],
    outputs: [],
    state_mutability: 'external',
  },
  {
    name: 'burn',
    type: 'function',
    inputs: [
      { name: 'amount', type: 'core::integer::u256' },
      { name: 'aztec_destination', type: 'core::felt252' },
    ],
    outputs: [],
    state_mutability: 'external',
  },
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
  {
    name: 'transfer',
    type: 'function',
    inputs: [
      { name: 'recipient', type: 'core::starknet::contract_address::ContractAddress' },
      { name: 'amount', type: 'core::integer::u256' },
    ],
    outputs: [{ type: 'core::bool' }],
    state_mutability: 'external',
  },
  {
    name: 'approve',
    type: 'function',
    inputs: [
      { name: 'spender', type: 'core::starknet::contract_address::ContractAddress' },
      { name: 'amount', type: 'core::integer::u256' },
    ],
    outputs: [{ type: 'core::bool' }],
    state_mutability: 'external',
  },
];

const VAULT_ABI = [
  {
    name: 'deposit',
    type: 'function',
    inputs: [
      { name: 'assets', type: 'core::integer::u256' },
      { name: 'receiver', type: 'core::starknet::contract_address::ContractAddress' },
    ],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'external',
  },
  {
    name: 'withdraw',
    type: 'function',
    inputs: [
      { name: 'assets', type: 'core::integer::u256' },
      { name: 'receiver', type: 'core::starknet::contract_address::ContractAddress' },
      { name: 'owner', type: 'core::starknet::contract_address::ContractAddress' },
    ],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'external',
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
    name: 'balance_of',
    type: 'function',
    inputs: [{ name: 'account', type: 'core::starknet::contract_address::ContractAddress' }],
    outputs: [{ type: 'core::integer::u256' }],
    state_mutability: 'view',
  },
  {
    name: 'convert_to_shares',
    type: 'function',
    inputs: [{ name: 'assets', type: 'core::integer::u256' }],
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

export class ZtarknetService {
  private provider: RpcProvider;
  private relayerAccount: Account | null = null;
  private wzecContract: Contract | null = null;
  private vaultContract: Contract | null = null;
  private isInitialized = false;

  constructor() {
    const rpcUrl = process.env.ZTARKNET_RPC_URL || 'https://ztarknet-madara.d.karnot.xyz';
    this.provider = new RpcProvider({ nodeUrl: rpcUrl });
    console.log('[ZTARKNET] Provider initialized with:', rpcUrl);
  }

  /**
   * Initialize the service with relayer account and contract addresses
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const privateKey = process.env.ZTARKNET_PRIVATE_KEY;
      const accountAddress = process.env.ZTARKNET_ACCOUNT_ADDRESS;
      const wzecAddress = process.env.WZEC_ZTARKNET_ADDRESS;
      const vaultAddress = process.env.VAULT_ADDRESS;

      if (!privateKey || !accountAddress) {
        console.warn('[ZTARKNET] Missing credentials - running in read-only mode');
        console.warn('[ZTARKNET] Set ZTARKNET_PRIVATE_KEY and ZTARKNET_ACCOUNT_ADDRESS for write operations');
      } else {
        // Create relayer account
        this.relayerAccount = new Account(this.provider, accountAddress, privateKey);
        console.log('[ZTARKNET] Relayer account initialized:', accountAddress);
      }

      // Initialize contracts if addresses provided
      if (wzecAddress) {
        this.wzecContract = new Contract(WZEC_ABI, wzecAddress, this.provider);
        if (this.relayerAccount) {
          this.wzecContract.connect(this.relayerAccount);
        }
        console.log('[ZTARKNET] wZEC contract initialized:', wzecAddress);
      }

      if (vaultAddress) {
        this.vaultContract = new Contract(VAULT_ABI, vaultAddress, this.provider);
        if (this.relayerAccount) {
          this.vaultContract.connect(this.relayerAccount);
        }
        console.log('[ZTARKNET] Vault contract initialized:', vaultAddress);
      }

      this.isInitialized = true;
      console.log('[ZTARKNET] Service fully initialized');
    } catch (error) {
      console.error('[ZTARKNET] Initialization error:', error);
      throw error;
    }
  }

  /**
   * Get the current chain ID
   */
  async getChainId(): Promise<string> {
    return await this.provider.getChainId();
  }

  /**
   * Mint wZEC tokens (called after Aztec burn is confirmed)
   */
  async mintWZEC(
    recipient: string,
    amount: bigint,
    bridgeNonce: string
  ): Promise<{ txHash: string }> {
    await this.initialize();

    if (!this.wzecContract || !this.relayerAccount) {
      throw new Error('wZEC contract or relayer account not initialized');
    }

    console.log('[ZTARKNET] Minting wZEC:', {
      recipient,
      amount: amount.toString(),
      bridgeNonce,
    });

    try {
      // Call mint function
      const tx = await this.wzecContract.mint(
        recipient,
        { low: amount, high: 0n }, // u256 format
        bridgeNonce
      );

      console.log('[ZTARKNET] Mint transaction submitted:', tx.transaction_hash);

      // Wait for transaction
      await this.provider.waitForTransaction(tx.transaction_hash);

      console.log('[ZTARKNET] Mint transaction confirmed');
      return { txHash: tx.transaction_hash };
    } catch (error) {
      console.error('[ZTARKNET] Mint error:', error);
      throw error;
    }
  }

  /**
   * Burn wZEC tokens (to bridge back to Aztec)
   */
  async burnWZEC(
    amount: bigint,
    aztecDestination: string
  ): Promise<{ txHash: string }> {
    await this.initialize();

    if (!this.wzecContract || !this.relayerAccount) {
      throw new Error('wZEC contract or relayer account not initialized');
    }

    console.log('[ZTARKNET] Burning wZEC:', {
      amount: amount.toString(),
      aztecDestination,
    });

    try {
      const tx = await this.wzecContract.burn(
        { low: amount, high: 0n },
        aztecDestination
      );

      console.log('[ZTARKNET] Burn transaction submitted:', tx.transaction_hash);
      await this.provider.waitForTransaction(tx.transaction_hash);

      console.log('[ZTARKNET] Burn transaction confirmed');
      return { txHash: tx.transaction_hash };
    } catch (error) {
      console.error('[ZTARKNET] Burn error:', error);
      throw error;
    }
  }

  /**
   * Get wZEC balance for an address
   */
  async getWZECBalance(address: string): Promise<bigint> {
    await this.initialize();

    if (!this.wzecContract) {
      console.warn('[ZTARKNET] wZEC contract not initialized, returning 0');
      return 0n;
    }

    try {
      const result = await this.wzecContract.balance_of(address);
      // Handle u256 return (low, high)
      const balance = typeof result === 'object' && 'low' in result
        ? BigInt(result.low) + (BigInt(result.high) << 128n)
        : BigInt(result);
      return balance;
    } catch (error) {
      console.error('[ZTARKNET] Balance check error:', error);
      return 0n;
    }
  }

  /**
   * Get vault info
   */
  async getVaultInfo(): Promise<{
    totalAssets: bigint;
    totalSupply: bigint;
    exchangeRate: string;
  }> {
    await this.initialize();

    if (!this.vaultContract) {
      return {
        totalAssets: 0n,
        totalSupply: 0n,
        exchangeRate: '1.0',
      };
    }

    try {
      const [totalAssetsResult, totalSupplyResult] = await Promise.all([
        this.vaultContract.total_assets(),
        this.vaultContract.total_supply(),
      ]);

      const totalAssets = this.parseU256(totalAssetsResult);
      const totalSupply = this.parseU256(totalSupplyResult);

      // Calculate exchange rate
      const exchangeRate = totalSupply > 0n
        ? (Number(totalAssets) / Number(totalSupply)).toFixed(8)
        : '1.0';

      return { totalAssets, totalSupply, exchangeRate };
    } catch (error) {
      console.error('[ZTARKNET] Vault info error:', error);
      return {
        totalAssets: 0n,
        totalSupply: 0n,
        exchangeRate: '1.0',
      };
    }
  }

  /**
   * Get vault shares balance for an address
   */
  async getVaultShares(address: string): Promise<bigint> {
    await this.initialize();

    if (!this.vaultContract) {
      return 0n;
    }

    try {
      const result = await this.vaultContract.balance_of(address);
      return this.parseU256(result);
    } catch (error) {
      console.error('[ZTARKNET] Vault shares check error:', error);
      return 0n;
    }
  }

  /**
   * Get recent burn events (for listener)
   */
  async getBurnEvents(fromBlock: number): Promise<Array<{
    from: string;
    amount: bigint;
    aztecDestination: string;
    blockNumber: number;
    txHash: string;
  }>> {
    await this.initialize();

    if (!this.wzecContract) {
      return [];
    }

    try {
      // Calculate burn event key
      const burnEventKey = hash.getSelectorFromName('Burn');

      const events = await this.provider.getEvents({
        address: this.wzecContract.address,
        keys: [[burnEventKey]],
        from_block: { block_number: fromBlock },
        to_block: 'latest',
        chunk_size: 100,
      });

      return events.events.map((event) => ({
        from: event.keys[1] || '',
        amount: BigInt(event.data[0] || 0),
        aztecDestination: event.data[1] || '',
        blockNumber: event.block_number || 0,
        txHash: event.transaction_hash,
      }));
    } catch (error) {
      console.error('[ZTARKNET] Get burn events error:', error);
      return [];
    }
  }

  /**
   * Parse u256 result from contract calls
   */
  private parseU256(result: unknown): bigint {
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

  /**
   * Check if service is ready for write operations
   */
  isWriteReady(): boolean {
    return this.isInitialized && this.relayerAccount !== null;
  }

  /**
   * Get provider for external use
   */
  getProvider(): RpcProvider {
    return this.provider;
  }
}

// Singleton instance
let ztarknetService: ZtarknetService | null = null;

export function getZtarknetService(): ZtarknetService {
  if (!ztarknetService) {
    ztarknetService = new ZtarknetService();
  }
  return ztarknetService;
}

