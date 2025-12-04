/**
 * Zcash Blockchain Listener - REAL Implementation
 *
 * Watches for incoming deposits to relayer-controlled shielded addresses
 * and triggers the minting process on Aztec.
 */

import { PrismaClient } from '@prisma/client';
import { updateDepositStatus } from '../routes/deposit.js';
import { getZcashService } from '../services/zcash.js';
import { getAztecService } from '../services/aztec.js';

const prisma = new PrismaClient();

let isRunning = false;
const POLL_INTERVAL = parseInt(process.env.ZCASH_POLL_INTERVAL || '10000'); // 10 seconds
const MIN_CONFIRMATIONS = parseInt(process.env.ZCASH_MIN_CONFIRMATIONS || '1');

/**
 * Start the Zcash listener
 */
export async function startZcashListener(): Promise<void> {
  if (isRunning) {
    console.log('[ZCASH-LISTENER] Already running');
    return;
  }

  isRunning = true;
  console.log('[ZCASH-LISTENER] Starting...');
  console.log('[ZCASH-LISTENER] Poll interval:', POLL_INTERVAL, 'ms');
  console.log('[ZCASH-LISTENER] Min confirmations:', MIN_CONFIRMATIONS);

  // Initialize services
  const zcashService = getZcashService();
  await zcashService.initialize();

  console.log('[ZCASH-LISTENER] Mode:', zcashService.isRealMode() ? 'REAL' : 'SIMULATION');

  // Start polling loop
  pollForDeposits();
}

/**
 * Stop the Zcash listener
 */
export function stopZcashListener(): void {
  isRunning = false;
  console.log('[ZCASH-LISTENER] Stopping...');
}

/**
 * Poll for new deposits
 */
async function pollForDeposits(): Promise<void> {
  const zcashService = getZcashService();
  const aztecService = getAztecService();

  while (isRunning) {
    try {
      // Get pending deposits that haven't expired
      const pendingDeposits = await prisma.deposit.findMany({
        where: {
          status: 'pending',
          expiresAt: { gt: new Date() },
        },
      });

      console.log(`[ZCASH-LISTENER] Checking ${pendingDeposits.length} pending deposits`);

      for (const deposit of pendingDeposits) {
        await checkDepositStatus(deposit, zcashService, aztecService);
      }

      // Also check deposits in confirming state
      const confirmingDeposits = await prisma.deposit.findMany({
        where: {
          status: 'confirming',
        },
      });

      for (const deposit of confirmingDeposits) {
        await checkConfirmation(deposit, zcashService, aztecService);
      }
    } catch (error) {
      console.error('[ZCASH-LISTENER] Poll error:', error);
    }

    // Wait before next poll
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
  }
}

/**
 * Check if a specific deposit has been funded
 */
async function checkDepositStatus(
  deposit: { id: string; shieldedAddress: string; amount: string; memo: string },
  zcashService: ReturnType<typeof getZcashService>,
  aztecService: ReturnType<typeof getAztecService>
): Promise<void> {
  try {
    const expectedAmount = parseFloat(deposit.amount);

    // Check for incoming transaction
    const result = await zcashService.checkDeposit(
      deposit.shieldedAddress,
      expectedAmount,
      0 // Check even unconfirmed
    );

    if (result.found && result.txid) {
      console.log(`[ZCASH-LISTENER] Deposit detected for ${deposit.id}:`, {
        txid: result.txid,
        confirmations: result.confirmations,
      });

      // Update status to confirming
      await updateDepositStatus(deposit.id, 'confirming', {
        zcashTxHash: result.txid,
      });

      // If already has enough confirmations, proceed to minting
      if (result.confirmations && result.confirmations >= MIN_CONFIRMATIONS) {
        await triggerAztecMint(deposit, result.memo || deposit.memo, aztecService);
      }
    }
  } catch (error) {
    console.error(`[ZCASH-LISTENER] Error checking deposit ${deposit.id}:`, error);
  }
}

/**
 * Check confirmation status for detected deposits
 */
async function checkConfirmation(
  deposit: { id: string; shieldedAddress: string; amount: string; memo: string; zcashTxHash: string | null },
  zcashService: ReturnType<typeof getZcashService>,
  aztecService: ReturnType<typeof getAztecService>
): Promise<void> {
  if (!deposit.zcashTxHash) return;

  try {
    const result = await zcashService.checkDeposit(
      deposit.shieldedAddress,
      parseFloat(deposit.amount),
      MIN_CONFIRMATIONS
    );

    if (result.found && result.confirmations && result.confirmations >= MIN_CONFIRMATIONS) {
      console.log(`[ZCASH-LISTENER] Deposit confirmed for ${deposit.id}:`, {
        confirmations: result.confirmations,
      });

      // Proceed to minting
      await triggerAztecMint(deposit, result.memo || deposit.memo, aztecService);
    }
  } catch (error) {
    console.error(`[ZCASH-LISTENER] Error checking confirmation ${deposit.id}:`, error);
  }
}

/**
 * Trigger minting on Aztec after Zcash confirmation
 */
async function triggerAztecMint(
  deposit: { id: string; amount: string; memo: string; aztecPublicKey: string | null },
  memoHex: string,
  aztecService: ReturnType<typeof getAztecService>
): Promise<void> {
  try {
    console.log(`[ZCASH-LISTENER] Triggering Aztec mint for deposit ${deposit.id}`);

    await updateDepositStatus(deposit.id, 'minting', {});

    // Parse memo to get partial note data
    const zcashService = getZcashService();
    const memoData = zcashService.parseMemo(memoHex);

    // Get commitment and public key
    const commitment = memoData?.commitment || '';
    const recipientPublicKey = memoData?.publicKey || deposit.aztecPublicKey || '';

    if (!recipientPublicKey) {
      throw new Error('No recipient public key found');
    }

    // Convert amount to satoshis (bigint)
    const amountSatoshis = BigInt(Math.floor(parseFloat(deposit.amount) * 1e8));

    // Mint on Aztec
    const { txHash } = await aztecService.mintPrivate(
      amountSatoshis,
      commitment,
      recipientPublicKey
    );

    console.log(`[ZCASH-LISTENER] Aztec mint completed for deposit ${deposit.id}:`, txHash);

    await updateDepositStatus(deposit.id, 'complete', {
      aztecTxHash: txHash,
    });
  } catch (error) {
    console.error(`[ZCASH-LISTENER] Mint error for deposit ${deposit.id}:`, error);
    await updateDepositStatus(deposit.id, 'failed', {
      errorMessage: error instanceof Error ? error.message : 'Minting failed',
    });
  }
}
