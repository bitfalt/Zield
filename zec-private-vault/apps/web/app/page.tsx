'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Shield,
  ArrowRight,
  Coins,
  TrendingUp,
  Lock,
  Zap,
  ArrowDownUp,
} from 'lucide-react';
import { PositionsSummary } from '@/components/ui/PositionsSummary';
import { RecentTransactions } from '@/components/ui/RecentTransactions';
import { VaultStats } from '@/components/ui/VaultStats';

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const flowSteps = [
  {
    icon: Shield,
    title: 'Deposit ZEC',
    description: 'Send ZEC privately from your Zcash wallet',
    color: 'zcash',
    href: '/deposit',
  },
  {
    icon: ArrowDownUp,
    title: 'Bridge',
    description: 'Move wZEC between Aztec and Ztarknet',
    color: 'aztec',
    href: '/bridge',
  },
  {
    icon: TrendingUp,
    title: 'Earn Yield',
    description: 'Deposit into the vault to earn returns',
    color: 'ztarknet',
    href: '/vault',
  },
  {
    icon: Coins,
    title: 'Withdraw',
    description: 'Exit back to shielded Zcash anytime',
    color: 'zcash',
    href: '/withdraw',
  },
];

export default function Dashboard() {
  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={staggerContainer}
      className="space-y-8"
    >
      {/* Hero Section */}
      <motion.section variants={fadeIn} className="text-center py-12">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zcash-500/10 border border-zcash-500/20 mb-6"
        >
          <Lock className="w-4 h-4 text-zcash-400" />
          <span className="text-sm text-zcash-400 font-medium">
            Privacy-First DeFi
          </span>
        </motion.div>

        <h1 className="text-5xl md:text-6xl font-bold mb-4">
          <span className="gradient-text">Zield</span>
          <span className="text-vault-100"> Private Vault</span>
        </h1>

        <p className="text-xl text-vault-400 max-w-2xl mx-auto mb-8">
          Earn yield on your ZEC while maintaining complete privacy. Bridge
          seamlessly between Zcash, Aztec, and Ztarknet.
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/deposit">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="btn-primary flex items-center gap-2"
            >
              <Zap className="w-5 h-5" />
              Start Earning
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </Link>
          <Link href="/vault">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="btn-secondary flex items-center gap-2"
            >
              View Vault
            </motion.button>
          </Link>
        </div>
      </motion.section>

      {/* Flow Steps */}
      <motion.section variants={fadeIn} className="py-8">
        <h2 className="text-2xl font-semibold text-center mb-8">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {flowSteps.map((step, index) => (
            <Link key={step.title} href={step.href}>
              <motion.div
                variants={fadeIn}
                whileHover={{ y: -4, scale: 1.02 }}
                className={`card hover:border-${step.color}-500/50 transition-all duration-300 cursor-pointer group h-full`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl bg-${step.color === 'zcash' ? 'zcash' : step.color === 'aztec' ? 'aztec-primary' : 'ztarknet-primary'}-500/20`}
                  >
                    <step.icon
                      className={`w-6 h-6 ${
                        step.color === 'zcash'
                          ? 'text-zcash-400'
                          : step.color === 'aztec'
                            ? 'text-aztec-secondary'
                            : 'text-ztarknet-secondary'
                      }`}
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-vault-500 text-sm">
                        Step {index + 1}
                      </span>
                    </div>
                    <h3 className="font-semibold text-vault-100 group-hover:text-zcash-400 transition-colors">
                      {step.title}
                    </h3>
                    <p className="text-sm text-vault-400 mt-1">
                      {step.description}
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-vault-600 group-hover:text-zcash-400 transition-colors" />
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Stats and Positions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={fadeIn} className="lg:col-span-2">
          <PositionsSummary />
        </motion.div>
        <motion.div variants={fadeIn}>
          <VaultStats />
        </motion.div>
      </div>

      {/* Recent Transactions */}
      <motion.div variants={fadeIn}>
        <RecentTransactions />
      </motion.div>

      {/* Privacy Guarantees */}
      <motion.section variants={fadeIn} className="py-8">
        <div className="card-highlight">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-zcash-500/20">
              <Shield className="w-8 h-8 text-zcash-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-vault-100 mb-2">
                Privacy Guarantees
              </h3>
              <ul className="space-y-2 text-vault-400">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-zcash-500" />
                  Shielded deposits hide your Zcash transaction graph
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-aztec-primary" />
                  Partial notes ensure private receiving on Aztec
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-ztarknet-primary" />
                  Bridge operations are unlinkable to your identity
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Relayer never learns your addresses or amounts
                </li>
              </ul>
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

