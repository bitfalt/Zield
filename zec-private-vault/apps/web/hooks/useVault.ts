'use client';

import { useState, useCallback, useEffect } from 'react';
import { vaultApi } from '@/lib/api';
import { useWallet } from './useWallet';
import { RpcProvider, Contract } from 'starknet';
import type { VaultInfo, VaultPosition } from '@zec-vault/shared';

// Vault ABI for direct contract calls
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
    name: 'balance_of',
    type: 'function',
    inputs: [{ name: 'account', type: 'core::starknet::contract_address::ContractAddress' }],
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

export function useVault() {
  const { address, isConnected } = useWallet();

  const [vaultInfo, setVaultInfo] = useState<VaultInfo | null>(null);
  const [userPosition, setUserPosition] = useState<VaultPosition | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load vault info on mount and when connected
  useEffect(() => {
    loadVaultInfo();
  }, [isConnected, address]);

  const loadVaultInfo = useCallback(async () => {
    setIsLoading(true);
    try {
      // Fetch vault info from relayer API
      const info = await vaultApi.getInfo() as VaultInfo;
      setVaultInfo(info);

      // If connected, fetch user position
      if (isConnected && address) {
        await loadUserPosition(address, info.exchangeRate);
      }

      setIsLoading(false);
    } catch (err) {
      console.error('[VAULT] Load error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load vault info');
      setIsLoading(false);
    }
  }, [isConnected, address]);

  const loadUserPosition = async (userAddress: string, exchangeRate: string) => {
    try {
      const vaultAddress = process.env.NEXT_PUBLIC_VAULT_ADDRESS;
      const rpcUrl = process.env.NEXT_PUBLIC_ZTARKNET_RPC_URL || 'https://ztarknet-madara.d.karnot.xyz';

      if (!vaultAddress) {
        // Use mock data if no contract deployed
        setUserPosition({
          shares: '0',
          assets: '0',
          pendingYield: '0',
        });
        return;
      }

      const provider = new RpcProvider({ nodeUrl: rpcUrl });
      const vaultContract = new Contract(VAULT_ABI, vaultAddress, provider);

      // Get user's vault shares
      const sharesResult = await vaultContract.balance_of(userAddress);
      const shares = parseU256(sharesResult);

      // Convert shares to assets
      let assets = 0n;
      if (shares > 0n) {
        const assetsResult = await vaultContract.convert_to_assets({
          low: shares,
          high: 0n,
        });
        assets = parseU256(assetsResult);
      }

      // Calculate pending yield
      const depositedAssets = shares; // Assuming 1:1 at deposit
      const currentAssets = assets;
      const pendingYield = currentAssets > depositedAssets ? currentAssets - depositedAssets : 0n;

      setUserPosition({
        shares: formatAmount(shares),
        assets: formatAmount(assets),
        pendingYield: formatAmount(pendingYield),
      });
    } catch (err) {
      console.error('[VAULT] Position load error:', err);
      // Set default position on error
      setUserPosition({
        shares: '0',
        assets: '0',
        pendingYield: '0',
      });
    }
  };

  const depositToVault = useCallback(
    async (amount: string) => {
      if (!address) {
        setError('Wallet not connected');
        return;
      }

      setIsActionLoading(true);
      setError(null);

      try {
        // In production, this would:
        // 1. Get the connected wallet's Account object
        // 2. Approve wZEC to vault contract
        // 3. Call vault.deposit(amount, address)

        // For now, log the intended action
        console.log('[VAULT] Deposit requested:', {
          amount,
          userAddress: address,
          vaultAddress: process.env.NEXT_PUBLIC_VAULT_ADDRESS,
        });

        // Simulate transaction delay
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Refresh position
        await loadVaultInfo();

        setIsActionLoading(false);
      } catch (err) {
        console.error('[VAULT] Deposit error:', err);
        setError(err instanceof Error ? err.message : 'Deposit failed');
        setIsActionLoading(false);
      }
    },
    [address, loadVaultInfo]
  );

  const withdrawFromVault = useCallback(
    async (shares: string) => {
      if (!address) {
        setError('Wallet not connected');
        return;
      }

      setIsActionLoading(true);
      setError(null);

      try {
        // In production, this would:
        // 1. Get the connected wallet's Account object
        // 2. Call vault.withdraw(assets, address, address)

        console.log('[VAULT] Withdraw requested:', {
          shares,
          userAddress: address,
          vaultAddress: process.env.NEXT_PUBLIC_VAULT_ADDRESS,
        });

        await new Promise((resolve) => setTimeout(resolve, 2000));
        await loadVaultInfo();

        setIsActionLoading(false);
      } catch (err) {
        console.error('[VAULT] Withdraw error:', err);
        setError(err instanceof Error ? err.message : 'Withdrawal failed');
        setIsActionLoading(false);
      }
    },
    [address, loadVaultInfo]
  );

  return {
    vaultInfo,
    userPosition,
    isLoading,
    isActionLoading,
    error,
    depositToVault,
    withdrawFromVault,
    refresh: loadVaultInfo,
  };
}

// Helper to parse u256 from contract result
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

// Helper to format amount for display
function formatAmount(amount: bigint, decimals = 8): string {
  const divisor = BigInt(10 ** decimals);
  const whole = amount / divisor;
  const fractional = amount % divisor;
  const fractionalStr = fractional.toString().padStart(decimals, '0');
  return `${whole}.${fractionalStr.slice(0, 6)}`.replace(/\.?0+$/, '') || '0';
}
