'use client';

import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowLeftRight,
  Vault,
  Check,
  Clock,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useTransactions } from '@/hooks/useTransactions';
import { formatTimestamp, shortenAddress } from '@zec-vault/shared';
import type { TransactionType, TransactionStatus } from '@zec-vault/shared';

const typeConfig: Record<
  TransactionType,
  { icon: React.ElementType; label: string; color: string }
> = {
  deposit: { icon: ArrowDown, label: 'Deposit', color: 'text-zcash-400' },
  bridge: { icon: ArrowLeftRight, label: 'Bridge', color: 'text-aztec-secondary' },
  vault_deposit: { icon: Vault, label: 'Vault Deposit', color: 'text-ztarknet-secondary' },
  vault_withdraw: { icon: ArrowUp, label: 'Vault Withdraw', color: 'text-ztarknet-secondary' },
  withdraw: { icon: ArrowUp, label: 'Withdraw', color: 'text-zcash-400' },
};

const statusConfig: Record<
  TransactionStatus,
  { icon: React.ElementType; color: string; bgColor: string }
> = {
  pending: { icon: Clock, color: 'text-amber-400', bgColor: 'bg-amber-500/20' },
  confirming: { icon: Clock, color: 'text-amber-400', bgColor: 'bg-amber-500/20' },
  confirmed: { icon: Check, color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' },
  bridging: { icon: ArrowLeftRight, color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
  completed: { icon: Check, color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' },
  failed: { icon: AlertCircle, color: 'text-red-400', bgColor: 'bg-red-500/20' },
};

export function RecentTransactions() {
  const { transactions, isLoading } = useTransactions();

  // Mock data for demo
  const mockTransactions = [
    {
      id: '1',
      type: 'deposit' as TransactionType,
      status: 'completed' as TransactionStatus,
      amount: '1.5',
      fromChain: 'zcash' as const,
      toChain: 'aztec' as const,
      timestamp: Date.now() - 3600000,
      txHashes: {},
    },
    {
      id: '2',
      type: 'bridge' as TransactionType,
      status: 'completed' as TransactionStatus,
      amount: '1.0',
      fromChain: 'aztec' as const,
      toChain: 'ztarknet' as const,
      timestamp: Date.now() - 7200000,
      txHashes: {},
    },
    {
      id: '3',
      type: 'vault_deposit' as TransactionType,
      status: 'pending' as TransactionStatus,
      amount: '0.5',
      fromChain: 'ztarknet' as const,
      toChain: 'ztarknet' as const,
      timestamp: Date.now() - 300000,
      txHashes: {},
    },
  ];

  const displayTransactions = transactions?.length ? transactions : mockTransactions;

  if (!displayTransactions.length) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-vault-100 mb-4">
          Recent Transactions
        </h3>
        <div className="text-center py-8 text-vault-500">
          <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No transactions yet</p>
          <p className="text-sm mt-1">Your activity will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-vault-100">
          Recent Transactions
        </h3>
        <button className="text-sm text-vault-400 hover:text-vault-200 transition-colors">
          View All
        </button>
      </div>

      <div className="space-y-3">
        {displayTransactions.slice(0, 5).map((tx, index) => {
          const typeInfo = typeConfig[tx.type];
          const statusInfo = statusConfig[tx.status];
          const TypeIcon = typeInfo.icon;
          const StatusIcon = statusInfo.icon;

          return (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between p-3 rounded-xl bg-vault-800/30 hover:bg-vault-800/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    tx.type === 'deposit' || tx.type === 'withdraw'
                      ? 'bg-zcash-500/20'
                      : tx.type === 'bridge'
                        ? 'bg-aztec-primary/20'
                        : 'bg-ztarknet-primary/20'
                  }`}
                >
                  <TypeIcon className={`w-4 h-4 ${typeInfo.color}`} />
                </div>
                <div>
                  <p className="font-medium text-vault-200">{typeInfo.label}</p>
                  <p className="text-xs text-vault-500">
                    {formatTimestamp(tx.timestamp)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-semibold text-vault-100">
                    {tx.amount} {tx.type.includes('vault') ? 'wZEC' : 'ZEC'}
                  </p>
                  <p className="text-xs text-vault-500">
                    {tx.fromChain} → {tx.toChain}
                  </p>
                </div>
                <div
                  className={`p-1.5 rounded-full ${statusInfo.bgColor}`}
                  title={tx.status}
                >
                  <StatusIcon className={`w-3.5 h-3.5 ${statusInfo.color}`} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

