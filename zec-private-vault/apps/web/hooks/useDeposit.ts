'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { depositApi } from '@/lib/api';
import { createWebSocket } from '@/lib/api';
import type { DepositInitResponse, DepositStatusResponse } from '@zec-vault/shared';

type DepositState = 'idle' | 'pending' | 'confirming' | 'minting' | 'complete' | 'error';

const STATUS_TO_STATE: Record<string, DepositState> = {
  pending: 'pending',
  confirming: 'confirming',
  minting: 'minting',
  complete: 'complete',
  completed: 'complete',
  failed: 'error',
};

const STATUS_TO_STEP: Record<string, string> = {
  pending: 'send',
  confirming: 'confirm',
  minting: 'mint',
  complete: 'complete',
  completed: 'complete',
};

export function useDeposit() {
  const [depositState, setDepositState] = useState<DepositState>('idle');
  const [depositId, setDepositId] = useState<string | null>(null);
  const [shieldedAddress, setShieldedAddress] = useState<string | null>(null);
  const [memo, setMemo] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<string>('init');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // Handle WebSocket messages
  const handleWSMessage = useCallback(
    (event: { type: string; payload: unknown }) => {
      if (event.type !== 'deposit:update') return;

      const payload = event.payload as { depositId: string; status: string };
      if (payload.depositId !== depositId) return;

      const newState = STATUS_TO_STATE[payload.status];
      const newStep = STATUS_TO_STEP[payload.status];

      if (newState) {
        setDepositState(newState);
      }
      if (newStep) {
        setCurrentStep(newStep);
      }
    },
    [depositId]
  );

  // Subscribe to WebSocket updates
  useEffect(() => {
    if (!depositId || depositState === 'complete' || depositState === 'error') {
      return;
    }

    // Try WebSocket first
    wsRef.current = createWebSocket(handleWSMessage);

    // Fallback to polling if WS fails
    if (!wsRef.current) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const status = await depositApi.getStatus(depositId) as DepositStatusResponse;
          const newState = STATUS_TO_STATE[status.status];
          const newStep = STATUS_TO_STEP[status.status];

          if (newState) {
            setDepositState(newState);
          }
          if (newStep) {
            setCurrentStep(newStep);
          }

          // Stop polling if complete or error
          if (status.status === 'complete' || status.status === 'failed') {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
            }
            if (status.status === 'failed' && status.errorMessage) {
              setError(status.errorMessage);
            }
          }
        } catch (err) {
          console.error('Polling error:', err);
        }
      }, 5000);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [depositId, depositState, handleWSMessage]);

  const initiateDeposit = useCallback(async (amount: string, aztecPublicKey?: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await depositApi.initiate({
        amount,
        aztecPublicKey,
      }) as DepositInitResponse;

      setDepositId(response.depositId);
      setShieldedAddress(response.shieldedAddress);
      setMemo(response.memo);
      setDepositState('pending');
      setCurrentStep('send');
      setIsLoading(false);

      console.log('[DEPOSIT] Initiated:', response.depositId);
    } catch (err) {
      console.error('[DEPOSIT] Initiate error:', err);
      setError(err instanceof Error ? err.message : 'Failed to initiate deposit');
      setDepositState('error');
      setIsLoading(false);
    }
  }, []);

  const resetDeposit = useCallback(() => {
    // Cleanup WebSocket and polling
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    setDepositState('idle');
    setDepositId(null);
    setShieldedAddress(null);
    setMemo(null);
    setCurrentStep('init');
    setError(null);
  }, []);

  return {
    depositState,
    depositId,
    shieldedAddress,
    memo,
    currentStep,
    isLoading,
    error,
    initiateDeposit,
    resetDeposit,
  };
}
