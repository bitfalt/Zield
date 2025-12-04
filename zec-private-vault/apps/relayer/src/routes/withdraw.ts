/**
 * Withdraw Routes - REAL Implementation
 *
 * Handles withdrawal flow from Ztarknet vault back to Zcash
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const prisma = new PrismaClient();

/**
 * POST /api/withdraw/initiate
 *
 * Initiate a withdrawal from vault back to Zcash
 */
router.post('/initiate', async (req, res) => {
  try {
    const { amount, zcashShieldedAddress, redeemFromVault } = req.body;

    if (!amount || !zcashShieldedAddress) {
      return res.status(400).json({
        error: 'Missing required fields: amount, zcashShieldedAddress',
      });
    }

    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    // Validate Zcash address format
    if (!zcashShieldedAddress.startsWith('zs') && !zcashShieldedAddress.startsWith('ztestsapling')) {
      return res.status(400).json({ error: 'Invalid Zcash shielded address' });
    }

    // Create withdrawal record
    const withdrawId = uuidv4();
    const initialStatus = redeemFromVault ? 'redeeming' : 'bridging';

    await prisma.withdrawal.create({
      data: {
        id: withdrawId,
        amount,
        zcashShieldedAddr: zcashShieldedAddress,
        redeemShares: redeemFromVault || false,
        status: initialStatus,
      },
    });

    console.log('[WITHDRAW] Created:', withdrawId);

    // Build steps based on whether vault redemption is needed
    const steps = redeemFromVault
      ? [
          { step: 1, action: 'Redeem vault shares', status: 'in_progress' },
          { step: 2, action: 'Bridge to Aztec', status: 'pending' },
          { step: 3, action: 'Burn on Aztec', status: 'pending' },
          { step: 4, action: 'Send to Zcash', status: 'pending' },
        ]
      : [
          { step: 1, action: 'Bridge to Aztec', status: 'in_progress' },
          { step: 2, action: 'Burn on Aztec', status: 'pending' },
          { step: 3, action: 'Send to Zcash', status: 'pending' },
        ];

    res.json({
      withdrawId,
      amount,
      zcashShieldedAddress,
      redeemFromVault,
      status: initialStatus,
      estimatedTime: '10-20 minutes',
      steps,
    });
  } catch (error) {
    console.error('[WITHDRAW] Initiate error:', error);
    res.status(500).json({ error: 'Failed to initiate withdrawal' });
  }
});

/**
 * GET /api/withdraw/:id/status
 *
 * Get the status of a withdrawal
 */
router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;

    const withdrawal = await prisma.withdrawal.findUnique({
      where: { id },
    });

    if (!withdrawal) {
      return res.status(404).json({ error: 'Withdrawal not found' });
    }

    // Build steps based on status
    const steps = buildWithdrawSteps(withdrawal.redeemShares, withdrawal.status);

    res.json({
      withdrawId: withdrawal.id,
      status: withdrawal.status,
      amount: withdrawal.amount,
      zcashShieldedAddress: withdrawal.zcashShieldedAddr,
      redeemFromVault: withdrawal.redeemShares,
      vaultTxHash: withdrawal.vaultTxHash,
      bridgeTxHash: withdrawal.bridgeTxHash,
      aztecBurnTxHash: withdrawal.aztecBurnTxHash,
      zcashTxHash: withdrawal.zcashTxHash,
      errorMessage: withdrawal.errorMessage,
      steps,
      createdAt: withdrawal.createdAt.toISOString(),
      completedAt: withdrawal.completedAt?.toISOString(),
    });
  } catch (error) {
    console.error('[WITHDRAW] Status error:', error);
    res.status(500).json({ error: 'Failed to get withdrawal status' });
  }
});

/**
 * Build step status based on current withdrawal status
 */
function buildWithdrawSteps(redeemShares: boolean, status: string) {
  const statusOrder = redeemShares
    ? ['redeeming', 'bridging', 'burning', 'sending', 'complete']
    : ['bridging', 'burning', 'sending', 'complete'];

  const currentIndex = statusOrder.indexOf(status);

  if (redeemShares) {
    return [
      {
        step: 1,
        action: 'Redeem vault shares',
        status: currentIndex >= 1 ? 'complete' : currentIndex === 0 ? 'in_progress' : 'pending',
      },
      {
        step: 2,
        action: 'Bridge to Aztec',
        status: currentIndex >= 2 ? 'complete' : currentIndex === 1 ? 'in_progress' : 'pending',
      },
      {
        step: 3,
        action: 'Burn on Aztec',
        status: currentIndex >= 3 ? 'complete' : currentIndex === 2 ? 'in_progress' : 'pending',
      },
      {
        step: 4,
        action: 'Send to Zcash',
        status: currentIndex >= 4 ? 'complete' : currentIndex === 3 ? 'in_progress' : 'pending',
      },
    ];
  }

  return [
    {
      step: 1,
      action: 'Bridge to Aztec',
      status: currentIndex >= 1 ? 'complete' : currentIndex === 0 ? 'in_progress' : 'pending',
    },
    {
      step: 2,
      action: 'Burn on Aztec',
      status: currentIndex >= 2 ? 'complete' : currentIndex === 1 ? 'in_progress' : 'pending',
    },
    {
      step: 3,
      action: 'Send to Zcash',
      status: currentIndex >= 3 ? 'complete' : currentIndex === 2 ? 'in_progress' : 'pending',
    },
  ];
}

/**
 * Update withdrawal status (internal use)
 */
export async function updateWithdrawalStatus(
  withdrawId: string,
  status: string,
  data: {
    vaultTxHash?: string;
    bridgeTxHash?: string;
    aztecBurnTxHash?: string;
    zcashTxHash?: string;
    errorMessage?: string;
  }
): Promise<void> {
  await prisma.withdrawal.update({
    where: { id: withdrawId },
    data: {
      status,
      ...data,
      ...(status === 'complete' ? { completedAt: new Date() } : {}),
    },
  });

  console.log('[WITHDRAW] Updated:', withdrawId, status);
}

export default router;
