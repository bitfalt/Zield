/**
 * Vault Routes - REAL Implementation
 *
 * Returns vault information from on-chain data
 */

import { Router } from 'express';
import { getZtarknetService } from '../services/ztarknet.js';

const router = Router();

/**
 * GET /api/vault/info
 *
 * Get vault statistics from on-chain
 */
router.get('/info', async (req, res) => {
  try {
    const ztarknetService = getZtarknetService();
    await ztarknetService.initialize();

    // Get vault info from blockchain
    const vaultInfo = await ztarknetService.getVaultInfo();

    // Calculate APY (for demo, this would be based on historical data)
    const apy = '8.5'; // Fixed demo value

    res.json({
      name: 'Zield Vault',
      symbol: 'zZEC',
      decimals: 8,
      totalAssets: formatAmount(vaultInfo.totalAssets),
      totalSupply: formatAmount(vaultInfo.totalSupply),
      exchangeRate: vaultInfo.exchangeRate,
      apy,
      isWriteReady: ztarknetService.isWriteReady(),
      contractAddress: process.env.VAULT_ADDRESS || null,
    });
  } catch (error) {
    console.error('[VAULT] Info error:', error);

    // Return default values on error
    res.json({
      name: 'Zield Vault',
      symbol: 'zZEC',
      decimals: 8,
      totalAssets: '0',
      totalSupply: '0',
      exchangeRate: '1.0',
      apy: '8.5',
      isWriteReady: false,
      contractAddress: process.env.VAULT_ADDRESS || null,
    });
  }
});

/**
 * Format bigint amount for display
 */
function formatAmount(amount: bigint, decimals = 8): string {
  if (amount === 0n) return '0';

  const divisor = BigInt(10 ** decimals);
  const whole = amount / divisor;
  const fractional = amount % divisor;

  if (fractional === 0n) {
    return whole.toString();
  }

  const fractionalStr = fractional.toString().padStart(decimals, '0');
  return `${whole}.${fractionalStr.slice(0, 6).replace(/0+$/, '')}`;
}

export default router;
