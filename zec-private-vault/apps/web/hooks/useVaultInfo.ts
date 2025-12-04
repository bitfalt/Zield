'use client';

import { useState, useCallback, useEffect } from 'react';
import { vaultApi } from '@/lib/api';
import type { VaultInfo } from '@zec-vault/shared';

export function useVaultInfo() {
  const [vaultInfo, setVaultInfo] = useState<VaultInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVaultInfo = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const info = await vaultApi.getInfo() as VaultInfo;
      setVaultInfo(info);
      setIsLoading(false);
    } catch (err) {
      console.error('[VAULT-INFO] Fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch vault info');
      setIsLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => {
    fetchVaultInfo();
  }, [fetchVaultInfo]);

  // Auto-refresh every minute
  useEffect(() => {
    const interval = setInterval(fetchVaultInfo, 60000);
    return () => clearInterval(interval);
  }, [fetchVaultInfo]);

  return {
    vaultInfo,
    isLoading,
    error,
    refresh: fetchVaultInfo,
  };
}
