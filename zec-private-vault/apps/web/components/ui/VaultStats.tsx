'use client';

import { motion } from 'framer-motion';
import { TrendingUp, Vault, Users, Lock } from 'lucide-react';
import { useVaultInfo } from '@/hooks/useVaultInfo';

export function VaultStats() {
  const { vaultInfo, isLoading } = useVaultInfo();

  const stats = [
    {
      label: 'Total Value Locked',
      value: vaultInfo?.tvl || '$0',
      icon: Lock,
      color: 'text-zcash-400',
    },
    {
      label: 'Current APY',
      value: `${vaultInfo?.apy || '0'}%`,
      icon: TrendingUp,
      color: 'text-emerald-400',
    },
    {
      label: 'Total Assets',
      value: `${vaultInfo?.totalAssets || '0'} wZEC`,
      icon: Vault,
      color: 'text-ztarknet-secondary',
    },
  ];

  return (
    <div className="card-highlight h-full">
      <h3 className="text-lg font-semibold text-vault-100 mb-4 flex items-center gap-2">
        <Vault className="w-5 h-5 text-ztarknet-secondary" />
        Vault Stats
      </h3>

      <div className="space-y-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-sm text-vault-400">{stat.label}</span>
            </div>
            <span className="font-semibold text-vault-100">{stat.value}</span>
          </motion.div>
        ))}
      </div>

      {/* Mini Chart Placeholder */}
      <div className="mt-6 h-24 rounded-lg bg-vault-800/50 flex items-center justify-center">
        <div className="flex items-end gap-1 h-16">
          {[40, 55, 45, 60, 50, 70, 65, 75, 80, 70, 85, 90].map((h, i) => (
            <motion.div
              key={i}
              initial={{ height: 0 }}
              animate={{ height: `${h}%` }}
              transition={{ delay: i * 0.05, duration: 0.5 }}
              className="w-2 rounded-t bg-gradient-to-t from-ztarknet-primary/50 to-ztarknet-secondary/80"
            />
          ))}
        </div>
      </div>

      <p className="text-xs text-vault-500 text-center mt-2">
        Exchange rate growth (30d)
      </p>
    </div>
  );
}

