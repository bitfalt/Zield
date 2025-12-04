'use client';

import { motion } from 'framer-motion';
import { Wallet, TrendingUp, ArrowUpRight } from 'lucide-react';
import { usePositions } from '@/hooks/usePositions';

export function PositionsSummary() {
  const { positions, isLoading } = usePositions();

  const chains = [
    {
      id: 'zcash',
      name: 'Zcash',
      icon: '🔒',
      balance: positions?.zcash?.available || '0',
      symbol: 'ZEC',
      color: 'zcash',
    },
    {
      id: 'aztec',
      name: 'Aztec',
      icon: '🏛️',
      balance: positions?.aztec?.wZEC || '0',
      symbol: 'wZEC',
      color: 'aztec',
      pending: positions?.aztec?.pendingDeposits,
    },
    {
      id: 'ztarknet',
      name: 'Ztarknet',
      icon: '⚡',
      balance: positions?.ztarknet?.wZEC || '0',
      symbol: 'wZEC',
      color: 'ztarknet',
      vaultShares: positions?.ztarknet?.vaultShares,
      yield: positions?.ztarknet?.pendingYield,
    },
  ];

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-vault-100 flex items-center gap-2">
          <Wallet className="w-5 h-5 text-vault-400" />
          Your Positions
        </h3>
        <div className="text-right">
          <p className="text-sm text-vault-400">Total Value</p>
          <p className="text-2xl font-bold gradient-text">
            ${positions?.totalValueUSD || '0.00'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {chains.map((chain, index) => (
          <motion.div
            key={chain.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`p-4 rounded-xl bg-vault-800/30 border border-vault-700/50 hover:border-${chain.color === 'zcash' ? 'zcash' : chain.color === 'aztec' ? 'aztec-primary' : 'ztarknet-primary'}-500/30 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{chain.icon}</span>
                <div>
                  <p className="font-medium text-vault-200">{chain.name}</p>
                  <p className="text-sm text-vault-500">
                    {parseFloat(chain.balance).toFixed(4)} {chain.symbol}
                  </p>
                </div>
              </div>

              <div className="text-right">
                {chain.vaultShares && parseFloat(chain.vaultShares) > 0 && (
                  <div className="flex items-center gap-1 text-ztarknet-secondary">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {chain.vaultShares} zvZEC
                    </span>
                  </div>
                )}
                {chain.yield && parseFloat(chain.yield) > 0 && (
                  <p className="text-xs text-emerald-400">
                    +{chain.yield} pending
                  </p>
                )}
                {chain.pending && parseFloat(chain.pending) > 0 && (
                  <p className="text-xs text-amber-400">
                    {chain.pending} pending
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mt-6 pt-4 border-t border-vault-700/50">
        <div className="flex gap-3">
          <a href="/deposit" className="flex-1 btn-secondary text-sm text-center">
            Deposit
          </a>
          <a href="/vault" className="flex-1 btn-primary text-sm text-center flex items-center justify-center gap-1">
            Earn Yield
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

