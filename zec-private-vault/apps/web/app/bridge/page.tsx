'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownUp,
  ArrowRight,
  Loader2,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { StepProgress } from '@/components/ui/StepProgress';
import { ChainSelector } from '@/components/ui/ChainSelector';
import { useBridge } from '@/hooks/useBridge';
import type { BridgeDirection } from '@zec-vault/shared';

const bridgeSteps = [
  { id: 'init', label: 'Initialize' },
  { id: 'burn', label: 'Burn' },
  { id: 'confirm', label: 'Confirm' },
  { id: 'mint', label: 'Mint' },
  { id: 'complete', label: 'Complete' },
];

export default function BridgePage() {
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState<BridgeDirection>('aztec-to-ztarknet');
  const {
    bridgeState,
    currentStep,
    isLoading,
    error,
    initiateBridge,
    resetBridge,
  } = useBridge();

  const sourceChain = direction === 'aztec-to-ztarknet' ? 'aztec' : 'ztarknet';
  const destChain = direction === 'aztec-to-ztarknet' ? 'ztarknet' : 'aztec';

  const handleSwapDirection = () => {
    setDirection(
      direction === 'aztec-to-ztarknet' ? 'ztarknet-to-aztec' : 'aztec-to-ztarknet'
    );
  };

  const handleBridge = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    await initiateBridge(direction, amount);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <PageHeader
        title="Bridge wZEC"
        description="Move wZEC between Aztec and Ztarknet with privacy"
        icon={ArrowDownUp}
        iconColor="text-aztec-secondary"
      />

      {/* Step Progress */}
      {bridgeState !== 'idle' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <StepProgress steps={bridgeSteps} currentStep={currentStep} />
        </motion.div>
      )}

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        {bridgeState === 'idle' && (
          <>
            {/* Chain Selection */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {/* Source Chain */}
                <div className="flex-1">
                  <label className="label">From</label>
                  <ChainSelector chain={sourceChain} disabled />
                </div>

                {/* Swap Button */}
                <motion.button
                  whileHover={{ rotate: 180 }}
                  transition={{ duration: 0.3 }}
                  onClick={handleSwapDirection}
                  className="mt-6 p-3 rounded-xl bg-vault-800 border border-vault-600 hover:border-zcash-500/50 transition-colors"
                >
                  <RefreshCw className="w-5 h-5 text-vault-400" />
                </motion.button>

                {/* Destination Chain */}
                <div className="flex-1">
                  <label className="label">To</label>
                  <ChainSelector chain={destChain} disabled />
                </div>
              </div>
            </div>

            {/* Amount Input */}
            <div className="space-y-2 mt-6">
              <div className="flex justify-between">
                <label className="label">Amount</label>
                <span className="text-sm text-vault-500">
                  Balance: <span className="text-vault-300">1.234 wZEC</span>
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.0"
                  className="input-lg pr-28"
                  min="0"
                  step="0.001"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  <button
                    onClick={() => setAmount('1.234')}
                    className="px-2 py-1 text-xs rounded bg-vault-700 text-vault-300 hover:bg-vault-600"
                  >
                    MAX
                  </button>
                  <span className="text-vault-400 font-semibold">wZEC</span>
                </div>
              </div>
            </div>

            {/* Bridge Info */}
            <div className="mt-6 p-4 rounded-xl bg-vault-800/30 border border-vault-700 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">Bridge Fee</span>
                <span className="text-vault-200">0.05%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">Estimated Time</span>
                <span className="text-vault-200">~5 minutes</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">You Will Receive</span>
                <span className="text-vault-100 font-semibold">
                  {amount ? (parseFloat(amount) * 0.9995).toFixed(6) : '0'} wZEC
                </span>
              </div>
            </div>

            {/* Privacy Note */}
            <div className="mt-4 p-4 rounded-xl bg-aztec-primary/10 border border-aztec-primary/20">
              <p className="text-sm text-aztec-secondary">
                <strong>Private Bridge:</strong> The burn on {sourceChain} and
                mint on {destChain} are unlinkable. Only you know both
                transactions belong to the same bridge operation.
              </p>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleBridge}
              disabled={!amount || parseFloat(amount) <= 0 || isLoading}
              className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Initializing Bridge...
                </>
              ) : (
                <>
                  Bridge wZEC
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </>
        )}

        {bridgeState === 'burning' && (
          <div className="text-center space-y-4">
            <div
              className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${
                sourceChain === 'aztec'
                  ? 'bg-aztec-primary/20'
                  : 'bg-ztarknet-primary/20'
              } mb-4`}
            >
              <Loader2
                className={`w-8 h-8 animate-spin ${
                  sourceChain === 'aztec'
                    ? 'text-aztec-secondary'
                    : 'text-ztarknet-secondary'
                }`}
              />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Burning on {sourceChain === 'aztec' ? 'Aztec' : 'Ztarknet'}
            </h3>
            <p className="text-vault-400">
              Privately burning {amount} wZEC. This transaction is encrypted.
            </p>
          </div>
        )}

        {bridgeState === 'confirming' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/20 mb-4">
              <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Waiting for Confirmation
            </h3>
            <p className="text-vault-400">
              The burn transaction is being finalized...
            </p>
          </div>
        )}

        {bridgeState === 'minting' && (
          <div className="text-center space-y-4">
            <div
              className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${
                destChain === 'aztec'
                  ? 'bg-aztec-primary/20'
                  : 'bg-ztarknet-primary/20'
              } mb-4`}
            >
              <Loader2
                className={`w-8 h-8 animate-spin ${
                  destChain === 'aztec'
                    ? 'text-aztec-secondary'
                    : 'text-ztarknet-secondary'
                }`}
              />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Minting on {destChain === 'aztec' ? 'Aztec' : 'Ztarknet'}
            </h3>
            <p className="text-vault-400">
              The relayer is minting your wZEC on the destination chain.
            </p>
          </div>
        )}

        {bridgeState === 'complete' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 mb-4">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Bridge Complete!
            </h3>
            <p className="text-vault-400">
              {amount} wZEC has been bridged to{' '}
              {destChain === 'aztec' ? 'Aztec' : 'Ztarknet'}.
            </p>
            <div className="flex gap-4 justify-center mt-6">
              <button onClick={resetBridge} className="btn-secondary">
                Bridge More
              </button>
              {destChain === 'ztarknet' && (
                <a href="/vault" className="btn-primary flex items-center gap-2">
                  Deposit to Vault
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        )}

        {bridgeState === 'error' && error && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Bridge Failed
            </h3>
            <p className="text-red-400">{error}</p>
            <button onClick={resetBridge} className="btn-secondary mt-4">
              Try Again
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

