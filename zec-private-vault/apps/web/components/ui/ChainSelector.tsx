'use client';

import { motion } from 'framer-motion';
import type { ChainId } from '@zec-vault/shared';

interface ChainSelectorProps {
  chain: ChainId;
  disabled?: boolean;
  onChange?: (chain: ChainId) => void;
}

const chainConfig = {
  zcash: {
    name: 'Zcash',
    color: 'zcash',
    icon: '🔒',
    bgClass: 'bg-zcash-500/20',
    borderClass: 'border-zcash-500/30',
    textClass: 'text-zcash-400',
  },
  aztec: {
    name: 'Aztec',
    color: 'aztec',
    icon: '🏛️',
    bgClass: 'bg-aztec-primary/20',
    borderClass: 'border-aztec-primary/30',
    textClass: 'text-aztec-secondary',
  },
  ztarknet: {
    name: 'Ztarknet',
    color: 'ztarknet',
    icon: '⚡',
    bgClass: 'bg-ztarknet-primary/20',
    borderClass: 'border-ztarknet-primary/30',
    textClass: 'text-ztarknet-secondary',
  },
};

export function ChainSelector({ chain, disabled, onChange }: ChainSelectorProps) {
  const config = chainConfig[chain];

  return (
    <motion.div
      whileHover={disabled ? {} : { scale: 1.02 }}
      className={`p-4 rounded-xl border-2 ${config.bgClass} ${config.borderClass} ${
        disabled ? 'cursor-default' : 'cursor-pointer'
      }`}
      onClick={() => !disabled && onChange?.(chain)}
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl">{config.icon}</span>
        <div>
          <p className={`font-semibold ${config.textClass}`}>{config.name}</p>
          <p className="text-xs text-vault-500">
            {chain === 'zcash'
              ? 'Shielded'
              : chain === 'aztec'
                ? 'Private L2'
                : 'ZK Rollup'}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

