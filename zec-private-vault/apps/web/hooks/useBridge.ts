'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { bridgeApi } from '@/lib/api';
import { createWebSocket } from '@/lib/api';
import { useWallet } from './useWallet';
import type { BridgeDirection, BridgeInitResponse, BridgeStatusResponse } from '@zec-vault/shared';

type BridgeState = 'idle' | 'burning' | 'confirming' | 'minting' | 'complete' | 'error';

const STATUS_TO_STATE: Record<string, BridgeState> = {
  pending: 'idle',
  burning: 'burning',
  confirming: 'confirming',
  minting: 'minting',
  complete: 'complete',
  completed: 'complete',
  failed: 'error',
};

const STATUS_TO_STEP: Record<string, string> = {
  pending: 'init',
  burning: 'burn',
  confirming: 'confirm',
  minting: 'mint',
  complete: 'complete',
  completed: 'complete',
};

export function useBridge() {
  const { address, ztarknetAddress, aztecAddress } = useWallet();

  const [bridgeState, setBridgeState] = useState<BridgeState>('idle');
  const [bridgeId, setBridgeId] = useState<string | null>(null);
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
      if (event.type !== 'bridge:update') return;

      const payload = event.payload as { bridgeId: string; status: string };
      if (payload.bridgeId !== bridgeId) return;

      const newState = STATUS_TO_STATE[payload.status];
      const newStep = STATUS_TO_STEP[payload.status];

      if (newState) {
        setBridgeState(newState);
      }
      if (newStep) {
        setCurrentStep(newStep);
      }
    },
    [bridgeId]
  );

  // Subscribe to updates
  useEffect(() => {
    if (!bridgeId || bridgeState === 'complete' || bridgeState === 'error') {
      return;
    }

    wsRef.current = createWebSocket(handleWSMessage);

    if (!wsRef.current) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const status = await bridgeApi.getStatus(bridgeId) as BridgeStatusResponse;
          const newState = STATUS_TO_STATE[status.status];
          const newStep = STATUS_TO_STEP[status.status];

          if (newState) {
            setBridgeState(newState);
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
  }, [bridgeId, bridgeState, handleWSMessage]);

  const initiateBridge = useCallback(
    async (direction: BridgeDirection, amount: string) => {
      if (!address) {
        setError('Wallet not connected');
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const sourceAddress = direction === 'aztec-to-ztarknet' 
          ? (aztecAddress || address)
          : (ztarknetAddress || address);
        
        const destinationAddress = direction === 'aztec-to-ztarknet'
          ? (ztarknetAddress || address)
          : (aztecAddress || address);

        const apiCall = direction === 'aztec-to-ztarknet'
          ? bridgeApi.initiateAztecToZtarknet
          : bridgeApi.initiateZtarknetToAztec;

        const response = await apiCall({
          amount,
          sourceAddress,
          destinationAddress,
        }) as BridgeInitResponse;

        setBridgeId(response.bridgeId);
        setBridgeState('burning');
        setCurrentStep('burn');
        setIsLoading(false);

        console.log('[BRIDGE] Initiated:', response.bridgeId);
      } catch (err) {
        console.error('[BRIDGE] Initiate error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initiate bridge');
        setBridgeState('error');
        setIsLoading(false);
      }
    },
    [address, aztecAddress, ztarknetAddress]
  );

  const resetBridge = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    setBridgeState('idle');
    setBridgeId(null);
    setCurrentStep('init');
    setError(null);
  }, []);

  return {
    bridgeState,
    bridgeId,
    currentStep,
    isLoading,
    error,
    initiateBridge,
    resetBridge,
  };
}
