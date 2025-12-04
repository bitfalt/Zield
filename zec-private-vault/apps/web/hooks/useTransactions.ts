'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { infoApi, createWebSocket } from '@/lib/api';
import { useWallet } from './useWallet';
import type { Transaction, TransactionStatus } from '@zec-vault/shared';

export function useTransactions() {
  const { address, isConnected } = useWallet();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  // Handle WebSocket updates
  const handleWSMessage = useCallback((event: { type: string; payload: unknown }) => {
    const updateTypes = ['deposit:update', 'bridge:update', 'withdraw:update'];
    if (!updateTypes.includes(event.type)) return;

    const payload = event.payload as {
      depositId?: string;
      bridgeId?: string;
      withdrawId?: string;
      status: string;
    };

    // Update transaction status in local state
    setTransactions((prev) =>
      prev.map((tx) => {
        if (
          (tx.type === 'deposit' && tx.id === payload.depositId) ||
          (tx.type === 'bridge' && tx.id === payload.bridgeId) ||
          (tx.type === 'withdraw' && tx.id === payload.withdrawId)
        ) {
          return { ...tx, status: payload.status as TransactionStatus };
        }
        return tx;
      })
    );
  }, []);

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await infoApi.getTransactions(address || undefined);
      const txList = Array.isArray(data)
        ? data
        : (data as { transactions: Transaction[] }).transactions || [];

      setTransactions(txList);
      setIsLoading(false);
    } catch (err) {
      console.error('[TRANSACTIONS] Fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
      setIsLoading(false);
    }
  }, [address]);

  // Fetch on mount and when address changes
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Connect WebSocket for real-time updates
  useEffect(() => {
    if (!isConnected) return;

    wsRef.current = createWebSocket(handleWSMessage);

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isConnected, handleWSMessage]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchTransactions, 30000);
    return () => clearInterval(interval);
  }, [fetchTransactions]);

  // Filter helpers
  const pendingTransactions = transactions.filter(
    (tx) => !['complete', 'completed', 'failed'].includes(tx.status)
  );

  const recentTransactions = transactions.slice(0, 10);

  return {
    transactions,
    pendingTransactions,
    recentTransactions,
    isLoading,
    error,
    refresh: fetchTransactions,
  };
}
