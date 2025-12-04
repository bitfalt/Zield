import type { ChainConfig, TokenInfo } from './types';

// ============================================
// Chain Configurations
// ============================================

export const CHAINS: Record<string, ChainConfig> = {
  zcash: {
    id: 'zcash',
    name: 'Zcash Testnet',
    rpcUrl: process.env.ZCASH_RPC_URL || 'http://localhost:8232',
    explorerUrl: 'https://testnet.zcashblockexplorer.com',
    isTestnet: true,
  },
  aztec: {
    id: 'aztec',
    name: 'Aztec Sandbox',
    rpcUrl: process.env.AZTEC_RPC_URL || 'http://localhost:8080',
    explorerUrl: '', // No explorer for sandbox
    isTestnet: true,
  },
  ztarknet: {
    id: 'ztarknet',
    name: 'Ztarknet',
    rpcUrl: process.env.ZTARKNET_RPC_URL || 'https://ztarknet-madara.d.karnot.xyz',
    explorerUrl: 'https://ztarknet-explorer.d.karnot.xyz',
    isTestnet: true,
  },
};

// ============================================
// Token Configurations
// ============================================

export const TOKENS: Record<string, TokenInfo> = {
  ZEC: {
    symbol: 'ZEC',
    name: 'Zcash',
    decimals: 8,
  },
  wZEC_AZTEC: {
    symbol: 'wZEC',
    name: 'Wrapped ZEC (Aztec)',
    decimals: 8,
    address: process.env.WZEC_AZTEC_ADDRESS,
  },
  wZEC_ZTARKNET: {
    symbol: 'wZEC',
    name: 'Wrapped ZEC (Ztarknet)',
    decimals: 8,
    address: process.env.WZEC_ZTARKNET_ADDRESS,
  },
  VAULT_SHARES: {
    symbol: 'zvZEC',
    name: 'Zield Vault ZEC Shares',
    decimals: 8,
    address: process.env.VAULT_ADDRESS,
  },
};

// ============================================
// Time Constants
// ============================================

export const DEPOSIT_EXPIRY_SECONDS = 3600; // 1 hour
export const BRIDGE_ESTIMATED_TIME_SECONDS = 300; // 5 minutes
export const WITHDRAW_ESTIMATED_TIME_SECONDS = 600; // 10 minutes

export const CONFIRMATION_BLOCKS = {
  zcash: 1, // For testnet
  aztec: 1,
  ztarknet: 1,
};

// ============================================
// Fee Constants (in basis points)
// ============================================

export const FEES = {
  deposit: 10, // 0.1%
  bridge: 5, // 0.05%
  withdraw: 10, // 0.1%
  vault: 0, // No deposit/withdraw fee for vault
};

// ============================================
// UI Constants
// ============================================

export const TRANSACTION_STEPS = {
  deposit: [
    { id: 'init', label: 'Initializing Deposit' },
    { id: 'zcash_send', label: 'Send ZEC' },
    { id: 'zcash_confirm', label: 'Zcash Confirmation' },
    { id: 'aztec_mint', label: 'Minting wZEC on Aztec' },
    { id: 'complete', label: 'Deposit Complete' },
  ],
  bridge_to_ztarknet: [
    { id: 'init', label: 'Initializing Bridge' },
    { id: 'aztec_burn', label: 'Burning on Aztec' },
    { id: 'confirm', label: 'Confirming Burn' },
    { id: 'ztarknet_mint', label: 'Minting on Ztarknet' },
    { id: 'complete', label: 'Bridge Complete' },
  ],
  bridge_to_aztec: [
    { id: 'init', label: 'Initializing Bridge' },
    { id: 'ztarknet_burn', label: 'Burning on Ztarknet' },
    { id: 'confirm', label: 'Confirming Burn' },
    { id: 'aztec_mint', label: 'Minting on Aztec' },
    { id: 'complete', label: 'Bridge Complete' },
  ],
  withdraw: [
    { id: 'init', label: 'Initializing Withdrawal' },
    { id: 'vault_redeem', label: 'Redeeming Vault Shares' },
    { id: 'bridge_aztec', label: 'Bridging to Aztec' },
    { id: 'aztec_burn', label: 'Burning wZEC' },
    { id: 'zcash_send', label: 'Sending ZEC' },
    { id: 'complete', label: 'Withdrawal Complete' },
  ],
};

// ============================================
// API Routes
// ============================================

export const API_ROUTES = {
  health: '/api/health',
  deposit: {
    initiate: '/api/deposit/initiate',
    status: (id: string) => `/api/deposit/${id}/status`,
  },
  bridge: {
    aztecToZtarknet: '/api/bridge/aztec-to-ztarknet/initiate',
    ztarknetToAztec: '/api/bridge/ztarknet-to-aztec/initiate',
    status: (id: string) => `/api/bridge/${id}/status`,
  },
  vault: {
    info: '/api/vault/info',
    deposit: '/api/vault/deposit',
    withdraw: '/api/vault/withdraw',
  },
  withdraw: {
    initiate: '/api/withdraw/initiate',
    status: (id: string) => `/api/withdraw/${id}/status`,
  },
  positions: '/api/positions',
  transactions: '/api/transactions',
};

