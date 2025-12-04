'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  Shield,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { StepProgress } from '@/components/ui/StepProgress';
import { useDeposit } from '@/hooks/useDeposit';
import { formatTokenAmount } from '@zec-vault/shared';

const depositSteps = [
  { id: 'init', label: 'Initialize' },
  { id: 'send', label: 'Send ZEC' },
  { id: 'confirm', label: 'Confirm' },
  { id: 'mint', label: 'Mint wZEC' },
  { id: 'complete', label: 'Complete' },
];

export default function DepositPage() {
  const [amount, setAmount] = useState('');
  const [copied, setCopied] = useState(false);
  const {
    depositState,
    shieldedAddress,
    memo,
    currentStep,
    isLoading,
    error,
    initiateDeposit,
    resetDeposit,
  } = useDeposit();

  const handleInitiate = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    await initiateDeposit(amount);
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <PageHeader
        title="Deposit ZEC"
        description="Send ZEC privately from your Zcash wallet to receive wZEC on Aztec"
        icon={ArrowDown}
        iconColor="text-zcash-400"
      />

      {/* Step Progress */}
      {depositState !== 'idle' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <StepProgress steps={depositSteps} currentStep={currentStep} />
        </motion.div>
      )}

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        {depositState === 'idle' && (
          <>
            {/* Amount Input */}
            <div className="space-y-4">
              <label className="label">Amount to Deposit</label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.0"
                  className="input-lg pr-20"
                  min="0"
                  step="0.001"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  <span className="text-vault-400 font-semibold">ZEC</span>
                </div>
              </div>
              <p className="text-sm text-vault-500">
                Minimum deposit: 0.001 ZEC
              </p>
            </div>

            {/* Privacy Info */}
            <div className="mt-6 p-4 rounded-xl bg-zcash-500/10 border border-zcash-500/20">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-zcash-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-zcash-300 font-medium">
                    Privacy Protected
                  </p>
                  <p className="text-sm text-vault-400 mt-1">
                    You&apos;ll receive a shielded address. The relayer cannot see
                    your identity or link this deposit to your Aztec account.
                  </p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleInitiate}
              disabled={!amount || parseFloat(amount) <= 0 || isLoading}
              className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Initializing...
                </>
              ) : (
                <>
                  Generate Deposit Address
                  <ArrowDown className="w-4 h-4" />
                </>
              )}
            </button>
          </>
        )}

        {depositState === 'pending' && shieldedAddress && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zcash-500/20 mb-4">
                <Shield className="w-8 h-8 text-zcash-400" />
              </div>
              <h3 className="text-xl font-semibold text-vault-100">
                Send {amount} ZEC
              </h3>
              <p className="text-vault-400 mt-2">
                Send exactly this amount to the shielded address below
              </p>
            </div>

            {/* Shielded Address */}
            <div className="space-y-2">
              <label className="label">Shielded Address</label>
              <div className="relative">
                <div className="p-4 rounded-xl bg-vault-800/50 border border-vault-600 font-mono text-sm break-all">
                  {shieldedAddress}
                </div>
                <button
                  onClick={() => copyToClipboard(shieldedAddress)}
                  className="absolute right-3 top-3 p-2 rounded-lg bg-vault-700 hover:bg-vault-600 transition-colors"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-vault-300" />
                  )}
                </button>
              </div>
            </div>

            {/* Memo Field */}
            {memo && (
              <div className="space-y-2">
                <label className="label">Memo (Required)</label>
                <div className="relative">
                  <div className="p-4 rounded-xl bg-vault-800/50 border border-vault-600 font-mono text-xs break-all">
                    {memo}
                  </div>
                  <button
                    onClick={() => copyToClipboard(memo)}
                    className="absolute right-3 top-3 p-2 rounded-lg bg-vault-700 hover:bg-vault-600 transition-colors"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4 text-vault-300" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-vault-500">
                  Include this memo in your Zcash transaction
                </p>
              </div>
            )}

            {/* Instructions */}
            <div className="p-4 rounded-xl bg-vault-800/30 border border-vault-700">
              <h4 className="font-medium text-vault-200 mb-3">Instructions:</h4>
              <ol className="space-y-2 text-sm text-vault-400">
                <li className="flex items-start gap-2">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-vault-700 flex items-center justify-center text-xs">
                    1
                  </span>
                  Open your Zcash wallet (Zecwallet, Zashi, etc.)
                </li>
                <li className="flex items-start gap-2">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-vault-700 flex items-center justify-center text-xs">
                    2
                  </span>
                  Send exactly {amount} ZEC to the shielded address
                </li>
                <li className="flex items-start gap-2">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-vault-700 flex items-center justify-center text-xs">
                    3
                  </span>
                  Include the memo field in your transaction
                </li>
                <li className="flex items-start gap-2">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-vault-700 flex items-center justify-center text-xs">
                    4
                  </span>
                  Wait for confirmation (~2 minutes)
                </li>
              </ol>
            </div>

            {/* Waiting indicator */}
            <div className="flex items-center justify-center gap-2 text-vault-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Waiting for transaction...</span>
            </div>
          </div>
        )}

        {depositState === 'confirming' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/20 mb-4">
              <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Confirming Transaction
            </h3>
            <p className="text-vault-400">
              Your Zcash transaction has been detected. Waiting for
              confirmations...
            </p>
          </div>
        )}

        {depositState === 'minting' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-aztec-primary/20 mb-4">
              <Loader2 className="w-8 h-8 text-aztec-secondary animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Minting wZEC on Aztec
            </h3>
            <p className="text-vault-400">
              The relayer is minting wZEC to your partial note. This is
              completely private.
            </p>
          </div>
        )}

        {depositState === 'complete' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 mb-4">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Deposit Complete!
            </h3>
            <p className="text-vault-400">
              You now have {amount} wZEC on Aztec. You can bridge to Ztarknet
              or stay on Aztec.
            </p>
            <div className="flex gap-4 justify-center mt-6">
              <button onClick={resetDeposit} className="btn-secondary">
                New Deposit
              </button>
              <a href="/bridge" className="btn-primary flex items-center gap-2">
                Bridge to Ztarknet
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}

        {depositState === 'error' && error && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Deposit Failed
            </h3>
            <p className="text-red-400">{error}</p>
            <button onClick={resetDeposit} className="btn-secondary mt-4">
              Try Again
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

