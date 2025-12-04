/**
 * Deposit Routes - REAL Implementation
 *
 * Handles deposit flow from Zcash to Aztec
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { getZcashService } from '../services/zcash.js';
import { getAztecService } from '../services/aztec.js';

const router = Router();
const prisma = new PrismaClient();

// Deposit expiry time (24 hours)
const DEPOSIT_EXPIRY_MS = 24 * 60 * 60 * 1000;

/**
 * POST /api/deposit/initiate
 *
 * Initialize a deposit by generating a shielded address and memo
 */
router.post('/initiate', async (req, res) => {
  try {
    const { amount, aztecPublicKey } = req.body;

    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    // Initialize services
    const zcashService = getZcashService();
    const aztecService = getAztecService();

    await zcashService.initialize();
    await aztecService.initialize();

    // Generate shielded address
    const shieldedAddress = await zcashService.generateShieldedAddress();

    // Generate partial note data for Aztec
    const { commitment, encryptedData } = aztecPublicKey
      ? aztecService.generatePartialNoteData(aztecPublicKey)
      : aztecService.generatePartialNoteData(uuidv4()); // Fallback for demo

    // Generate memo with partial note data
    const memo = zcashService.generatePartialNoteMemo(aztecPublicKey, commitment);

    // Create deposit record
    const depositId = uuidv4();
    const expiresAt = new Date(Date.now() + DEPOSIT_EXPIRY_MS);

    await prisma.deposit.create({
      data: {
        id: depositId,
        amount,
        shieldedAddress,
        memo,
        commitment,
        aztecPublicKey: aztecPublicKey || null,
        status: 'pending',
        expiresAt,
      },
    });

    console.log('[DEPOSIT] Created:', depositId);

    res.json({
      depositId,
      shieldedAddress,
      memo: encryptedData,
      amount,
      expiresAt: expiresAt.toISOString(),
      instructions: {
        step1: `Send exactly ${amount} ZEC to the shielded address`,
        step2: 'Include the memo field in your transaction',
        step3: 'Wait for confirmation (typically 10 blocks)',
        step4: 'wZEC will be minted to your Aztec address',
      },
    });
  } catch (error) {
    console.error('[DEPOSIT] Initiate error:', error);
    res.status(500).json({ error: 'Failed to initiate deposit' });
  }
});

/**
 * GET /api/deposit/:id/status
 *
 * Get the status of a deposit
 */
router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;

    const deposit = await prisma.deposit.findUnique({
      where: { id },
    });

    if (!deposit) {
      return res.status(404).json({ error: 'Deposit not found' });
    }

    res.json({
      depositId: deposit.id,
      status: deposit.status,
      amount: deposit.amount,
      shieldedAddress: deposit.shieldedAddress,
      zcashTxHash: deposit.zcashTxHash,
      aztecTxHash: deposit.aztecTxHash,
      confirmations: deposit.confirmations || 0,
      errorMessage: deposit.errorMessage,
      createdAt: deposit.createdAt.toISOString(),
      expiresAt: deposit.expiresAt?.toISOString(),
    });
  } catch (error) {
    console.error('[DEPOSIT] Status error:', error);
    res.status(500).json({ error: 'Failed to get deposit status' });
  }
});

/**
 * Update deposit status (internal use)
 */
export async function updateDepositStatus(
  depositId: string,
  status: string,
  data: {
    zcashTxHash?: string;
    aztecTxHash?: string;
    confirmations?: number;
    errorMessage?: string;
  }
): Promise<void> {
  await prisma.deposit.update({
    where: { id: depositId },
    data: {
      status,
      ...data,
      ...(status === 'complete' ? { completedAt: new Date() } : {}),
    },
  });

  console.log('[DEPOSIT] Updated:', depositId, status);
}

export default router;
