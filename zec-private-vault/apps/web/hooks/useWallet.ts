'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { connect as starknetConnect, disconnect as starknetDisconnect } from 'get-starknet';

interface WalletState {
  // Connection state
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;

  // Addresses
  address: string | null;
  aztecAddress: string | null;
  ztarknetAddress: string | null;

  // Starknet wallet info
  walletId: string | null;
  walletName: string | null;

  // Actions
  connect: () => Promise<void>;
  disconnect: () => void;
  setAztecAddress: (address: string) => void;
  setZtarknetAddress: (address: string) => void;
}

export const useWallet = create<WalletState>()(
  persist(
    (set, get) => ({
      isConnected: false,
      isConnecting: false,
      error: null,
      address: null,
      aztecAddress: null,
      ztarknetAddress: null,
      walletId: null,
      walletName: null,

      connect: async () => {
        set({ isConnecting: true, error: null });

        try {
          // Try to connect using get-starknet
          const starknet = await starknetConnect({
            modalMode: 'alwaysAsk',
            modalTheme: 'dark',
          });

          if (!starknet) {
            throw new Error('No wallet selected');
          }

          // Enable the wallet
          await starknet.enable();

          if (!starknet.isConnected || !starknet.selectedAddress) {
            throw new Error('Wallet connection failed');
          }

          const address = starknet.selectedAddress;

          console.log('[WALLET] Connected to', starknet.name, 'address:', address);

          set({
            isConnected: true,
            isConnecting: false,
            address,
            ztarknetAddress: address, // Same address for Ztarknet
            walletId: starknet.id,
            walletName: starknet.name,
            error: null,
          });

          // Listen for account changes
          starknet.on('accountsChanged', (accounts: string[]) => {
            if (accounts.length === 0) {
              get().disconnect();
            } else {
              set({
                address: accounts[0],
                ztarknetAddress: accounts[0],
              });
            }
          });

          // Listen for network changes
          starknet.on('networkChanged', (network: string) => {
            console.log('[WALLET] Network changed:', network);
            // Could validate network here
          });
        } catch (error) {
          console.error('[WALLET] Connection error:', error);

          // If get-starknet fails, try fallback mock connection for demo
          if (process.env.NODE_ENV === 'development') {
            console.log('[WALLET] Falling back to demo connection');
            await fallbackConnect(set);
            return;
          }

          set({
            error: error instanceof Error ? error.message : 'Failed to connect wallet',
            isConnecting: false,
          });
        }
      },

      disconnect: () => {
        try {
          starknetDisconnect();
        } catch {
          // Ignore disconnect errors
        }

        set({
          isConnected: false,
          address: null,
          aztecAddress: null,
          ztarknetAddress: null,
          walletId: null,
          walletName: null,
          error: null,
        });

        console.log('[WALLET] Disconnected');
      },

      setAztecAddress: (address: string) => {
        set({ aztecAddress: address });
      },

      setZtarknetAddress: (address: string) => {
        set({ ztarknetAddress: address });
      },
    }),
    {
      name: 'zield-wallet',
      partialize: (state) => ({
        address: state.address,
        aztecAddress: state.aztecAddress,
        ztarknetAddress: state.ztarknetAddress,
        walletId: state.walletId,
        walletName: state.walletName,
      }),
    }
  )
);

/**
 * Fallback connection for development/demo when no wallet extension
 */
async function fallbackConnect(
  set: (state: Partial<WalletState>) => void
): Promise<void> {
  // Simulate connection delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Generate deterministic demo address
  const demoAddress =
    '0x' +
    Array(64)
      .fill(0)
      .map((_, i) => ((i * 7 + 3) % 16).toString(16))
      .join('');

  set({
    isConnected: true,
    isConnecting: false,
    address: demoAddress,
    ztarknetAddress: demoAddress,
    walletId: 'demo',
    walletName: 'Demo Wallet',
    error: null,
  });

  console.log('[WALLET] Connected with demo wallet:', demoAddress);
}

/**
 * Hook to get the connected wallet's Starknet account
 */
export function useStarknetAccount() {
  const { address, isConnected } = useWallet();

  return {
    address,
    isConnected,
    // In a full implementation, this would return the actual Account object
    // for signing transactions
  };
}
