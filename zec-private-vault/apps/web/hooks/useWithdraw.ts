'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { withdrawApi, createWebSocket } from '@/lib/api';
import type { WithdrawInitResponse, WithdrawStatusResponse } from '@zec-vault/shared';

type WithdrawState = 'idle' | 'redeeming' | 'bridging' | 'burning' | 'sending' | 'complete' | 'error';

const STATUS_TO_STATE: Record<string, WithdrawState> = {
  pending: 'idle',
  redeeming: 'redeeming',
  bridging: 'bridging',
  burning: 'burning',
  sending: 'sending',
  complete: 'complete',
  completed: 'complete',
  failed: 'error',
};

const STATUS_TO_STEP: Record<string, string> = {
  pending: 'init',
  redeeming: 'redeem',
  bridging: 'bridge',
  burning: 'burn',
  sending: 'send',
  complete: 'complete',
  completed: 'complete',
};

export function useWithdraw() {
  const [withdrawState, setWithdrawState] = useState<WithdrawState>('idle');
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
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
      if (event.type !== 'withdraw:update') return;

      const payload = event.payload as { withdrawId: string; status: string };
      if (payload.withdrawId !== withdrawId) return;

      const newState = STATUS_TO_STATE[payload.status];
      const newStep = STATUS_TO_STEP[payload.status];

      if (newState) {
        setWithdrawState(newState);
      }
      if (newStep) {
        setCurrentStep(newStep);
      }
    },
    [withdrawId]
  );

  // Subscribe to updates
  useEffect(() => {
    if (!withdrawId || withdrawState === 'complete' || withdrawState === 'error') {
      return;
    }

    wsRef.current = createWebSocket(handleWSMessage);

    if (!wsRef.current) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const status = await withdrawApi.getStatus(withdrawId) as WithdrawStatusResponse;
          const newState = STATUS_TO_STATE[status.status];
          const newStep = STATUS_TO_STEP[status.status];

          if (newState) {
            setWithdrawState(newState);
          }
          if (newStep) {
            setCurrentStep(newStep);
          }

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
  }, [withdrawId, withdrawState, handleWSMessage]);

  const initiateWithdraw = useCallback(
    async (amount: string, zcashShieldedAddress: string, redeemFromVault: boolean) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await withdrawApi.initiate({
          amount,
          zcashShieldedAddress,
          redeemFromVault,
        }) as WithdrawInitResponse;

        setWithdrawId(response.withdrawId);
        setWithdrawState(redeemFromVault ? 'redeeming' : 'bridging');
        setCurrentStep(redeemFromVault ? 'redeem' : 'bridge');
        setIsLoading(false);

        console.log('[WITHDRAW] Initiated:', response.withdrawId);
      } catch (err) {
        console.error('[WITHDRAW] Initiate error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initiate withdrawal');
        setWithdrawState('error');
        setIsLoading(false);
      }
    },
    []
  );

  const resetWithdraw = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    setWithdrawState('idle');
    setWithdrawId(null);
    setCurrentStep('init');
    setError(null);
  }, []);

  return {
    withdrawState,
    withdrawId,
    currentStep,
    isLoading,
    error,
    initiateWithdraw,
    resetWithdraw,
  };
}
