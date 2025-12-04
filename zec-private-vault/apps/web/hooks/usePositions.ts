'use client';

import { useState, useCallback, useEffect } from 'react';
import { infoApi } from '@/lib/api';
import { useWallet } from './useWallet';
import { getZtarknetService } from '@/lib/ztarknet-client';
import type { Position } from '@zec-vault/shared';

export function usePositions() {
  const { address, isConnected } = useWallet();

  const [positions, setPositions] = useState<Position[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPositions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch from relayer API
      const data = await infoApi.getPositions(address || undefined);
      const apiPositions = Array.isArray(data) ? data : (data as { positions: Position[] }).positions || [];

      // Enrich with on-chain data if connected
      if (isConnected && address) {
        const enrichedPositions = await enrichWithOnChainData(address, apiPositions);
        setPositions(enrichedPositions);
      } else {
        setPositions(apiPositions);
      }

      setIsLoading(false);
    } catch (err) {
      console.error('[POSITIONS] Fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch positions');
      setIsLoading(false);
    }
  }, [address, isConnected]);

  // Fetch on mount and when address changes
  useEffect(() => {
    fetchPositions();
  }, [fetchPositions]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchPositions, 30000);
    return () => clearInterval(interval);
  }, [fetchPositions]);

  return {
    positions,
    isLoading,
    error,
    refresh: fetchPositions,
  };
}

/**
 * Enrich positions with real on-chain balances
 */
async function enrichWithOnChainData(
  address: string,
  apiPositions: Position[]
): Promise<Position[]> {
  const enriched: Position[] = [...apiPositions];

  try {
    // Try to get real Ztarknet balance
    const ztarknetClient = await getZtarknetService();

    if (ztarknetClient) {
      const wzecBalance = await ztarknetClient.getWZECBalance(address);
      const vaultShares = await ztarknetClient.getVaultShares(address);

      // Update or add Ztarknet position
      const ztarknetIndex = enriched.findIndex((p) => p.chain === 'ztarknet');
      const ztarknetPosition: Position = {
        chain: 'ztarknet',
        wzecBalance: formatAmount(wzecBalance),
        vaultShares: formatAmount(vaultShares),
        pendingYield: '0', // Would calculate from vault
      };

      if (ztarknetIndex >= 0) {
        enriched[ztarknetIndex] = ztarknetPosition;
      } else {
        enriched.push(ztarknetPosition);
      }
    }
  } catch (err) {
    console.warn('[POSITIONS] On-chain enrichment failed:', err);
  }

  // Ensure we always have entries for all chains
  const chains = ['zcash', 'aztec', 'ztarknet'] as const;
  for (const chain of chains) {
    if (!enriched.find((p) => p.chain === chain)) {
      enriched.push({
        chain,
        wzecBalance: '0',
        vaultShares: chain === 'ztarknet' ? '0' : undefined,
        pendingYield: chain === 'ztarknet' ? '0' : undefined,
      });
    }
  }

  return enriched;
}

/**
 * Format bigint amount for display
 */
function formatAmount(amount: bigint, decimals = 8): string {
  const divisor = BigInt(10 ** decimals);
  const whole = amount / divisor;
  const fractional = amount % divisor;

  if (fractional === 0n) {
    return whole.toString();
  }

  const fractionalStr = fractional.toString().padStart(decimals, '0');
  return `${whole}.${fractionalStr.slice(0, 6).replace(/0+$/, '')}`;
}
