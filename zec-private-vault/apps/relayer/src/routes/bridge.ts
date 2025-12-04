/**
 * Bridge Routes - REAL Implementation
 *
 * Handles bridging between Aztec and Ztarknet
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { getAztecService } from '../services/aztec.js';
import { getZtarknetService } from '../services/ztarknet.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * POST /api/bridge/aztec-to-ztarknet/initiate
 *
 * Bridge wZEC from Aztec to Ztarknet
 */
router.post('/aztec-to-ztarknet/initiate', async (req, res) => {
  try {
    const { amount, sourceAddress, destinationAddress } = req.body;

    if (!amount || !sourceAddress || !destinationAddress) {
      return res.status(400).json({
        error: 'Missing required fields: amount, sourceAddress, destinationAddress',
      });
    }

    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    // Create bridge record
    const bridgeId = uuidv4();

    await prisma.bridge.create({
      data: {
        id: bridgeId,
        amount,
        direction: 'aztec-to-ztarknet',
        sourceAddress,
        destAddress: destinationAddress,
        status: 'pending',
      },
    });

    console.log('[BRIDGE] Created Aztec->Ztarknet:', bridgeId);

    res.json({
      bridgeId,
      direction: 'aztec-to-ztarknet',
      amount,
      sourceAddress,
      destinationAddress,
      status: 'pending',
      estimatedTime: '5-10 minutes',
      steps: [
        { step: 1, action: 'Burn wZEC on Aztec', status: 'pending' },
        { step: 2, action: 'Wait for confirmation', status: 'pending' },
        { step: 3, action: 'Mint wZEC on Ztarknet', status: 'pending' },
      ],
    });
  } catch (error) {
    console.error('[BRIDGE] Aztec->Ztarknet error:', error);
    res.status(500).json({ error: 'Failed to initiate bridge' });
  }
});

/**
 * POST /api/bridge/ztarknet-to-aztec/initiate
 *
 * Bridge wZEC from Ztarknet back to Aztec
 */
router.post('/ztarknet-to-aztec/initiate', async (req, res) => {
  try {
    const { amount, sourceAddress, destinationAddress } = req.body;

    if (!amount || !sourceAddress || !destinationAddress) {
      return res.status(400).json({
        error: 'Missing required fields: amount, sourceAddress, destinationAddress',
      });
    }

    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    // Create bridge record
    const bridgeId = uuidv4();

    await prisma.bridge.create({
      data: {
        id: bridgeId,
        amount,
        direction: 'ztarknet-to-aztec',
        sourceAddress,
        destAddress: destinationAddress,
        status: 'pending',
      },
    });

    console.log('[BRIDGE] Created Ztarknet->Aztec:', bridgeId);

    res.json({
      bridgeId,
      direction: 'ztarknet-to-aztec',
      amount,
      sourceAddress,
      destinationAddress,
      status: 'pending',
      estimatedTime: '5-10 minutes',
      steps: [
        { step: 1, action: 'Burn wZEC on Ztarknet', status: 'pending' },
        { step: 2, action: 'Wait for confirmation', status: 'pending' },
        { step: 3, action: 'Mint wZEC on Aztec', status: 'pending' },
      ],
    });
  } catch (error) {
    console.error('[BRIDGE] Ztarknet->Aztec error:', error);
    res.status(500).json({ error: 'Failed to initiate bridge' });
  }
});

/**
 * GET /api/bridge/:id/status
 *
 * Get the status of a bridge operation
 */
router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;

    const bridge = await prisma.bridge.findUnique({
      where: { id },
    });

    if (!bridge) {
      return res.status(404).json({ error: 'Bridge not found' });
    }

    // Build steps based on status
    const steps = buildBridgeSteps(bridge.direction, bridge.status);

    res.json({
      bridgeId: bridge.id,
      status: bridge.status,
      direction: bridge.direction,
      amount: bridge.amount,
      sourceAddress: bridge.sourceAddress,
      destinationAddress: bridge.destAddress,
      sourceTxHash: bridge.sourceTxHash,
      destTxHash: bridge.destTxHash,
      errorMessage: bridge.errorMessage,
      steps,
      createdAt: bridge.createdAt.toISOString(),
      completedAt: bridge.completedAt?.toISOString(),
    });
  } catch (error) {
    console.error('[BRIDGE] Status error:', error);
    res.status(500).json({ error: 'Failed to get bridge status' });
  }
});

/**
 * Build step status based on current bridge status
 */
function buildBridgeSteps(direction: string, status: string) {
  const statusOrder = ['pending', 'burning', 'confirming', 'minting', 'complete'];
  const currentIndex = statusOrder.indexOf(status);

  return [
    {
      step: 1,
      action: direction === 'aztec-to-ztarknet' ? 'Burn wZEC on Aztec' : 'Burn wZEC on Ztarknet',
      status: currentIndex >= 1 ? 'complete' : currentIndex === 0 ? 'pending' : 'pending',
    },
    {
      step: 2,
      action: 'Wait for confirmation',
      status: currentIndex >= 2 ? 'complete' : currentIndex === 1 ? 'in_progress' : 'pending',
    },
    {
      step: 3,
      action: direction === 'aztec-to-ztarknet' ? 'Mint wZEC on Ztarknet' : 'Mint wZEC on Aztec',
      status: currentIndex >= 4 ? 'complete' : currentIndex === 3 ? 'in_progress' : 'pending',
    },
  ];
}

/**
 * Update bridge status (internal use)
 */
export async function updateBridgeStatus(
  bridgeId: string,
  status: string,
  data: {
    sourceTxHash?: string;
    destTxHash?: string;
    errorMessage?: string;
  }
): Promise<void> {
  await prisma.bridge.update({
    where: { id: bridgeId },
    data: {
      status,
      ...data,
      ...(status === 'complete' ? { completedAt: new Date() } : {}),
    },
  });

  console.log('[BRIDGE] Updated:', bridgeId, status);
}

export default router;
