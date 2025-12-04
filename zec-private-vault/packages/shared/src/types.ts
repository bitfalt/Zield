/**
 * Shared Types for ZEC Private Vault
 */

// ============= CHAINS =============

export type Chain = 'zcash' | 'aztec' | 'ztarknet';

export type BridgeDirection = 'aztec-to-ztarknet' | 'ztarknet-to-aztec';

// ============= STATUS TYPES =============

export type TransactionStatus =
  | 'pending'
  | 'confirming'
  | 'minting'
  | 'burning'
  | 'bridging'
  | 'redeeming'
  | 'sending'
  | 'complete'
  | 'completed'
  | 'failed';

export type DepositStep = 'init' | 'send' | 'confirm' | 'mint' | 'complete';
export type BridgeStep = 'init' | 'burn' | 'confirm' | 'mint' | 'complete';
export type WithdrawStep = 'init' | 'redeem' | 'bridge' | 'burn' | 'send' | 'complete';

// ============= DEPOSIT =============

export interface DepositInitRequest {
  amount: string;
  aztecPublicKey?: string;
}

export interface DepositInitResponse {
  depositId: string;
  shieldedAddress: string;
  memo: string;
  amount: string;
  expiresAt: string;
  instructions: {
    step1: string;
    step2: string;
    step3: string;
    step4: string;
  };
}

export interface DepositStatusResponse {
  depositId: string;
  status: TransactionStatus;
  amount: string;
  shieldedAddress: string;
  zcashTxHash?: string;
  aztecTxHash?: string;
  confirmations: number;
  errorMessage?: string;
  createdAt: string;
  expiresAt?: string;
}

// ============= BRIDGE =============

export interface BridgeInitRequest {
  amount: string;
  sourceAddress: string;
  destinationAddress: string;
}

export interface BridgeInitResponse {
  bridgeId: string;
  direction: BridgeDirection;
  amount: string;
  sourceAddress: string;
  destinationAddress: string;
  status: TransactionStatus;
  estimatedTime: string;
  steps: Array<{
    step: number;
    action: string;
    status: string;
  }>;
}

export interface BridgeStatusResponse {
  bridgeId: string;
  status: TransactionStatus;
  direction: BridgeDirection;
  amount: string;
  sourceAddress: string;
  destinationAddress: string;
  sourceTxHash?: string;
  destTxHash?: string;
  errorMessage?: string;
  steps: Array<{
    step: number;
    action: string;
    status: string;
  }>;
  createdAt: string;
  completedAt?: string;
}

// ============= WITHDRAW =============

export interface WithdrawInitRequest {
  amount: string;
  zcashShieldedAddress: string;
  redeemFromVault: boolean;
}

export interface WithdrawInitResponse {
  withdrawId: string;
  amount: string;
  zcashShieldedAddress: string;
  redeemFromVault: boolean;
  status: TransactionStatus;
  estimatedTime: string;
  steps: Array<{
    step: number;
    action: string;
    status: string;
  }>;
}

export interface WithdrawStatusResponse {
  withdrawId: string;
  status: TransactionStatus;
  amount: string;
  zcashShieldedAddress: string;
  redeemFromVault: boolean;
  vaultTxHash?: string;
  bridgeTxHash?: string;
  aztecBurnTxHash?: string;
  zcashTxHash?: string;
  errorMessage?: string;
  steps: Array<{
    step: number;
    action: string;
    status: string;
  }>;
  createdAt: string;
  completedAt?: string;
}

// ============= VAULT =============

export interface VaultInfo {
  name: string;
  symbol: string;
  decimals: number;
  totalAssets: string;
  totalSupply: string;
  exchangeRate: string;
  apy: string;
  isWriteReady: boolean;
  contractAddress: string | null;
}

export interface VaultPosition {
  shares: string;
  assets: string;
  pendingYield: string;
}

// ============= POSITIONS =============

export interface Position {
  chain: Chain;
  wzecBalance: string;
  vaultShares?: string;
  pendingYield?: string;
}

export interface PositionsResponse {
  positions: Position[];
  stats?: {
    completedDeposits: number;
    completedBridges: number;
    completedWithdrawals: number;
  };
}

// ============= TRANSACTIONS =============

export interface Transaction {
  id: string;
  type: 'deposit' | 'bridge' | 'withdraw';
  amount: string;
  status: TransactionStatus;
  direction?: BridgeDirection;
  txHash?: string;
  createdAt: string;
  completedAt?: string;
}

export interface TransactionsResponse {
  transactions: Transaction[];
}

// ============= HEALTH =============

export interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  services: {
    zcash: {
      connected: boolean;
      realMode: boolean;
    };
    aztec: {
      connected: boolean;
      canWrite: boolean;
    };
    ztarknet: {
      connected: boolean;
      canWrite: boolean;
    };
    database: {
      connected: boolean;
    };
  };
}

// ============= WEBSOCKET =============

export interface WSMessage {
  type: 'deposit:update' | 'bridge:update' | 'withdraw:update';
  payload: {
    depositId?: string;
    bridgeId?: string;
    withdrawId?: string;
    status: TransactionStatus;
    [key: string]: unknown;
  };
}

export interface WSSubscription {
  type: 'subscribe';
  payload: {
    deposits?: string[];
    bridges?: string[];
    withdrawals?: string[];
  };
}
