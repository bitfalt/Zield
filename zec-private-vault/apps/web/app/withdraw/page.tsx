'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Shield,
  Loader2,
  Check,
  AlertCircle,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { StepProgress } from '@/components/ui/StepProgress';
import { useWithdraw } from '@/hooks/useWithdraw';

const withdrawSteps = [
  { id: 'init', label: 'Initialize' },
  { id: 'redeem', label: 'Redeem Shares' },
  { id: 'bridge', label: 'Bridge to Aztec' },
  { id: 'burn', label: 'Burn wZEC' },
  { id: 'send', label: 'Send ZEC' },
  { id: 'complete', label: 'Complete' },
];

export default function WithdrawPage() {
  const [amount, setAmount] = useState('');
  const [zcashAddress, setZcashAddress] = useState('');
  const [redeemShares, setRedeemShares] = useState(true);
  const {
    withdrawState,
    currentStep,
    isLoading,
    error,
    estimatedZEC,
    initiateWithdraw,
    resetWithdraw,
  } = useWithdraw();

  const handleWithdraw = async () => {
    if (!amount || parseFloat(amount) <= 0 || !zcashAddress) return;
    await initiateWithdraw(amount, zcashAddress, redeemShares);
  };

  const isValidAddress =
    zcashAddress.startsWith('ztestsapling') || zcashAddress.startsWith('zs');

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <PageHeader
        title="Withdraw to Zcash"
        description="Exit back to shielded Zcash with full privacy"
        icon={ArrowUpRight}
        iconColor="text-zcash-400"
      />

      {/* Step Progress */}
      {withdrawState !== 'idle' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <StepProgress steps={withdrawSteps} currentStep={currentStep} />
        </motion.div>
      )}

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        {withdrawState === 'idle' && (
          <>
            {/* Source Selection */}
            <div className="space-y-4">
              <label className="label">Withdraw From</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setRedeemShares(true)}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    redeemShares
                      ? 'border-ztarknet-primary bg-ztarknet-primary/10'
                      : 'border-vault-600 hover:border-vault-500'
                  }`}
                >
                  <p className="font-medium text-vault-100">Vault Shares</p>
                  <p className="text-sm text-vault-400 mt-1">
                    Redeem zvZEC + yield
                  </p>
                  <p className="text-xs text-vault-500 mt-2">
                    Balance: 0.5 zvZEC
                  </p>
                </button>
                <button
                  onClick={() => setRedeemShares(false)}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    !redeemShares
                      ? 'border-aztec-primary bg-aztec-primary/10'
                      : 'border-vault-600 hover:border-vault-500'
                  }`}
                >
                  <p className="font-medium text-vault-100">wZEC on Aztec</p>
                  <p className="text-sm text-vault-400 mt-1">
                    Direct withdraw
                  </p>
                  <p className="text-xs text-vault-500 mt-2">
                    Balance: 0.25 wZEC
                  </p>
                </button>
              </div>
            </div>

            {/* Amount Input */}
            <div className="space-y-2 mt-6">
              <div className="flex justify-between">
                <label className="label">Amount</label>
                <span className="text-sm text-vault-500">
                  Max:{' '}
                  <span className="text-vault-300">
                    {redeemShares ? '0.5 zvZEC' : '0.25 wZEC'}
                  </span>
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
                    onClick={() => setAmount(redeemShares ? '0.5' : '0.25')}
                    className="px-2 py-1 text-xs rounded bg-vault-700 text-vault-300 hover:bg-vault-600"
                  >
                    MAX
                  </button>
                  <span className="text-vault-400 font-semibold">
                    {redeemShares ? 'zvZEC' : 'wZEC'}
                  </span>
                </div>
              </div>
            </div>

            {/* Zcash Address Input */}
            <div className="space-y-2 mt-6">
              <label className="label flex items-center gap-2">
                <Shield className="w-4 h-4 text-zcash-400" />
                Zcash Shielded Address
              </label>
              <input
                type="text"
                value={zcashAddress}
                onChange={(e) => setZcashAddress(e.target.value)}
                placeholder="ztestsapling1..."
                className={`input font-mono text-sm ${
                  zcashAddress && !isValidAddress
                    ? 'border-red-500 focus:border-red-500'
                    : ''
                }`}
              />
              {zcashAddress && !isValidAddress && (
                <p className="text-xs text-red-400">
                  Please enter a valid shielded address (starts with
                  ztestsapling or zs)
                </p>
              )}
            </div>

            {/* Withdrawal Summary */}
            <div className="mt-6 p-4 rounded-xl bg-vault-800/30 border border-vault-700 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">Source</span>
                <span className="text-vault-200">
                  {redeemShares ? 'Vault (Ztarknet)' : 'wZEC (Aztec)'}
                </span>
              </div>
              {redeemShares && (
                <div className="flex justify-between text-sm">
                  <span className="text-vault-400">Including Yield</span>
                  <span className="text-emerald-400">+0.02 wZEC</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">Bridge Fee</span>
                <span className="text-vault-200">0.05%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">Estimated Time</span>
                <span className="text-vault-200">~10 minutes</span>
              </div>
              <div className="pt-2 border-t border-vault-700">
                <div className="flex justify-between">
                  <span className="text-vault-300 font-medium">
                    You Will Receive
                  </span>
                  <span className="text-zcash-400 font-bold">
                    ~{amount ? (parseFloat(amount) * 0.999).toFixed(6) : '0'} ZEC
                  </span>
                </div>
              </div>
            </div>

            {/* Privacy Note */}
            <div className="mt-4 p-4 rounded-xl bg-zcash-500/10 border border-zcash-500/20">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-zcash-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-zcash-300 font-medium">
                    Full Privacy Maintained
                  </p>
                  <p className="text-sm text-vault-400 mt-1">
                    Your withdrawal will arrive in a shielded Zcash address.
                    There is no link between your vault position and the final
                    ZEC transaction.
                  </p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleWithdraw}
              disabled={
                !amount ||
                parseFloat(amount) <= 0 ||
                !zcashAddress ||
                !isValidAddress ||
                isLoading
              }
              className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Initiating Withdrawal...
                </>
              ) : (
                <>
                  <ArrowUpRight className="w-4 h-4" />
                  Withdraw to Zcash
                </>
              )}
            </button>
          </>
        )}

        {withdrawState === 'redeeming' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-ztarknet-primary/20 mb-4">
              <Loader2 className="w-8 h-8 text-ztarknet-secondary animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Redeeming Vault Shares
            </h3>
            <p className="text-vault-400">
              Converting your vault shares back to wZEC...
            </p>
          </div>
        )}

        {withdrawState === 'bridging' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-aztec-primary/20 mb-4">
              <Loader2 className="w-8 h-8 text-aztec-secondary animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Bridging to Aztec
            </h3>
            <p className="text-vault-400">
              Moving wZEC from Ztarknet to Aztec...
            </p>
          </div>
        )}

        {withdrawState === 'burning' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-aztec-primary/20 mb-4">
              <Loader2 className="w-8 h-8 text-aztec-secondary animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Burning wZEC
            </h3>
            <p className="text-vault-400">
              Privately burning wZEC on Aztec to release ZEC...
            </p>
          </div>
        )}

        {withdrawState === 'sending' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zcash-500/20 mb-4">
              <Loader2 className="w-8 h-8 text-zcash-400 animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Sending ZEC
            </h3>
            <p className="text-vault-400">
              Sending shielded ZEC to your wallet...
            </p>
          </div>
        )}

        {withdrawState === 'complete' && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 mb-4">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Withdrawal Complete!
            </h3>
            <p className="text-vault-400">
              {estimatedZEC} ZEC has been sent to your shielded address.
            </p>
            <div className="p-4 rounded-xl bg-vault-800/50 mt-4">
              <p className="text-sm text-vault-400 mb-1">Sent to</p>
              <p className="font-mono text-sm text-vault-200 break-all">
                {zcashAddress}
              </p>
            </div>
            <button onClick={resetWithdraw} className="btn-secondary mt-6">
              New Withdrawal
            </button>
          </div>
        )}

        {withdrawState === 'error' && error && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-xl font-semibold text-vault-100">
              Withdrawal Failed
            </h3>
            <p className="text-red-400">{error}</p>
            <button onClick={resetWithdraw} className="btn-secondary mt-4">
              Try Again
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

