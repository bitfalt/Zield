'use client';

import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor?: string;
}

export function PageHeader({
  title,
  description,
  icon: Icon,
  iconColor = 'text-zcash-400',
}: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center mb-8"
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-vault-800/50 border border-vault-700 mb-4`}
      >
        <Icon className={`w-8 h-8 ${iconColor}`} />
      </motion.div>
      <h1 className="text-3xl font-bold text-vault-100 mb-2">{title}</h1>
      <p className="text-vault-400 max-w-md mx-auto">{description}</p>
    </motion.div>
  );
}

