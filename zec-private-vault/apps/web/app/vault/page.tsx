'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Vault,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  Loader2,
  Check,
  Info,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { useVault } from '@/hooks/useVault';

type VaultAction = 'deposit' | 'withdraw';

export default function VaultPage() {
  const [action, setAction] = useState<VaultAction>('deposit');
  const [amount, setAmount] = useState('');
  const {
    vaultInfo,
    userPosition,
    isLoading,
    isActionLoading,
    depositToVault,
    withdrawFromVault,
  } = useVault();

  const handleAction = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    if (action === 'deposit') {
      await depositToVault(amount);
    } else {
      await withdrawFromVault(amount);
    }
    setAmount('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <PageHeader
        title="Yield Vault"
        description="Deposit wZEC to earn yield on Ztarknet"
        icon={Vault}
        iconColor="text-ztarknet-secondary"
      />

      {/* Vault Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <div className="card">
          <p className="text-sm text-vault-400 mb-1">TVL</p>
          <p className="text-2xl font-bold text-vault-100">
            {vaultInfo?.tvl || '$0'}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-vault-400 mb-1">APY</p>
          <p className="text-2xl font-bold text-emerald-400">
            {vaultInfo?.apy || '0'}%
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-vault-400 mb-1">Total Assets</p>
          <p className="text-2xl font-bold text-vault-100">
            {vaultInfo?.totalAssets || '0'} wZEC
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-vault-400 mb-1">Exchange Rate</p>
          <p className="text-2xl font-bold text-vault-100">
            1:{vaultInfo?.exchangeRate || '1.00'}
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Position */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-highlight"
        >
          <h3 className="text-lg font-semibold text-vault-100 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-ztarknet-secondary" />
            Your Position
          </h3>

          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-lg bg-vault-800/50">
              <span className="text-vault-400">Vault Shares</span>
              <span className="text-vault-100 font-semibold">
                {userPosition?.shares || '0'} zvZEC
              </span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-vault-800/50">
              <span className="text-vault-400">Deposited Value</span>
              <span className="text-vault-100 font-semibold">
                {userPosition?.assets || '0'} wZEC
              </span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-emerald-400">Pending Yield</span>
              <span className="text-emerald-400 font-semibold">
                +{userPosition?.pendingYield || '0'} wZEC
              </span>
            </div>
          </div>

          {/* Yield Info */}
          <div className="mt-4 p-3 rounded-lg bg-vault-800/30 flex items-start gap-2">
            <Info className="w-4 h-4 text-vault-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-vault-500">
              Yield is generated from lending and liquidity strategies. Exchange
              rate increases over time as yield accrues.
            </p>
          </div>
        </motion.div>

        {/* Deposit/Withdraw Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card"
        >
          {/* Action Tabs */}
          <div className="flex gap-2 p-1 rounded-xl bg-vault-800 mb-6">
            <button
              onClick={() => setAction('deposit')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
                action === 'deposit'
                  ? 'bg-ztarknet-primary text-white'
                  : 'text-vault-400 hover:text-vault-200'
              }`}
            >
              <ArrowDown className="w-4 h-4" />
              Deposit
            </button>
            <button
              onClick={() => setAction('withdraw')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
                action === 'withdraw'
                  ? 'bg-ztarknet-primary text-white'
                  : 'text-vault-400 hover:text-vault-200'
              }`}
            >
              <ArrowUp className="w-4 h-4" />
              Withdraw
            </button>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="label">
                {action === 'deposit' ? 'Deposit Amount' : 'Withdraw Amount'}
              </label>
              <span className="text-sm text-vault-500">
                Balance:{' '}
                <span className="text-vault-300">
                  {action === 'deposit'
                    ? '0.5 wZEC'
                    : `${userPosition?.shares || '0'} zvZEC`}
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
                  onClick={() =>
                    setAmount(action === 'deposit' ? '0.5' : userPosition?.shares || '0')
                  }
                  className="px-2 py-1 text-xs rounded bg-vault-700 text-vault-300 hover:bg-vault-600"
                >
                  MAX
                </button>
                <span className="text-vault-400 font-semibold">
                  {action === 'deposit' ? 'wZEC' : 'zvZEC'}
                </span>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="mt-4 p-4 rounded-xl bg-vault-800/30 border border-vault-700 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-vault-400">
                {action === 'deposit' ? 'You will receive' : 'You will receive'}
              </span>
              <span className="text-vault-100 font-semibold">
                {amount
                  ? action === 'deposit'
                    ? `${(parseFloat(amount) / parseFloat(vaultInfo?.exchangeRate || '1')).toFixed(6)} zvZEC`
                    : `${(parseFloat(amount) * parseFloat(vaultInfo?.exchangeRate || '1')).toFixed(6)} wZEC`
                  : action === 'deposit'
                    ? '0 zvZEC'
                    : '0 wZEC'}
              </span>
            </div>
            {action === 'deposit' && (
              <div className="flex justify-between text-sm">
                <span className="text-vault-400">Current APY</span>
                <span className="text-emerald-400">{vaultInfo?.apy || '0'}%</span>
              </div>
            )}
          </div>

          {/* Action Button */}
          <button
            onClick={handleAction}
            disabled={!amount || parseFloat(amount) <= 0 || isActionLoading}
            className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
          >
            {isActionLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {action === 'deposit' ? 'Depositing...' : 'Withdrawing...'}
              </>
            ) : (
              <>
                {action === 'deposit' ? (
                  <>
                    <ArrowDown className="w-4 h-4" />
                    Deposit to Vault
                  </>
                ) : (
                  <>
                    <ArrowUp className="w-4 h-4" />
                    Withdraw from Vault
                  </>
                )}
              </>
            )}
          </button>
        </motion.div>
      </div>

      {/* Vault Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card"
      >
        <h3 className="text-lg font-semibold text-vault-100 mb-4">
          About the Vault
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-vault-200 mb-2">Strategy</h4>
            <p className="text-sm text-vault-400">
              The Zield vault employs a diversified yield strategy across
              multiple DeFi protocols on Ztarknet. Funds are allocated to
              lending markets and liquidity pools to generate consistent returns.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-vault-200 mb-2">Security</h4>
            <p className="text-sm text-vault-400">
              The vault contract is based on the ERC4626 standard. Deposits and
              withdrawals are processed atomically. The exchange rate can only
              increase, protecting depositors from impermanent loss.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

