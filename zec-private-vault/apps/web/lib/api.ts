/**
 * API Client - REAL Implementation
 *
 * Handles all communication with the relayer service
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_RELAYER_URL || 'http://localhost:3001';
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';

/**
 * Generic fetch wrapper with error handling
 */
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Deposit API
 */
export const depositApi = {
  initiate: (data: { amount: string; aztecPublicKey?: string }) =>
    fetchApi('/api/deposit/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getStatus: (depositId: string) =>
    fetchApi(`/api/deposit/${depositId}/status`),
};

/**
 * Bridge API
 */
export const bridgeApi = {
  initiateAztecToZtarknet: (data: {
    amount: string;
    sourceAddress: string;
    destinationAddress: string;
  }) =>
    fetchApi('/api/bridge/aztec-to-ztarknet/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  initiateZtarknetToAztec: (data: {
    amount: string;
    sourceAddress: string;
    destinationAddress: string;
  }) =>
    fetchApi('/api/bridge/ztarknet-to-aztec/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getStatus: (bridgeId: string) =>
    fetchApi(`/api/bridge/${bridgeId}/status`),
};

/**
 * Withdraw API
 */
export const withdrawApi = {
  initiate: (data: {
    amount: string;
    zcashShieldedAddress: string;
    redeemFromVault: boolean;
  }) =>
    fetchApi('/api/withdraw/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getStatus: (withdrawId: string) =>
    fetchApi(`/api/withdraw/${withdrawId}/status`),
};

/**
 * Vault API
 */
export const vaultApi = {
  getInfo: () => fetchApi('/api/vault/info'),
};

/**
 * Info API
 */
export const infoApi = {
  health: () => fetchApi('/api/health'),

  getPositions: (address?: string) =>
    fetchApi(`/api/positions${address ? `?address=${address}` : ''}`),

  getTransactions: (address?: string) =>
    fetchApi(`/api/transactions${address ? `?address=${address}` : ''}`),
};

/**
 * WebSocket connection for real-time updates
 */
export function createWebSocket(
  onMessage: (event: { type: string; payload: unknown }) => void
): WebSocket | null {
  try {
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('[WS] Connected');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch (err) {
        console.error('[WS] Parse error:', err);
      }
    };

    ws.onerror = (error) => {
      console.error('[WS] Error:', error);
    };

    ws.onclose = () => {
      console.log('[WS] Disconnected');
    };

    return ws;
  } catch (error) {
    console.error('[WS] Connection failed:', error);
    return null;
  }
}

/**
 * Subscribe to specific event types
 */
export function subscribeToUpdates(
  ws: WebSocket,
  subscriptions: {
    deposits?: string[];
    bridges?: string[];
    withdrawals?: string[];
  }
): void {
  if (ws.readyState !== WebSocket.OPEN) {
    console.warn('[WS] Not connected, cannot subscribe');
    return;
  }

  ws.send(
    JSON.stringify({
      type: 'subscribe',
      payload: subscriptions,
    })
  );
}
