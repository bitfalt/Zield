'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield, Menu, X, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { shortenAddress } from '@zec-vault/shared';

const navLinks = [
  { href: '/', label: 'Dashboard' },
  { href: '/deposit', label: 'Deposit' },
  { href: '/bridge', label: 'Bridge' },
  { href: '/vault', label: 'Vault' },
  { href: '/withdraw', label: 'Withdraw' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isConnected, address, connect, disconnect } = useWallet();

  return (
    <nav className="sticky top-0 z-50 border-b border-vault-800/50 bg-vault-950/80 backdrop-blur-xl">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <motion.div
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.5 }}
              className="p-2 rounded-xl bg-zcash-500/20 group-hover:bg-zcash-500/30 transition-colors"
            >
              <Shield className="w-5 h-5 text-zcash-400" />
            </motion.div>
            <span className="font-bold text-xl">
              <span className="gradient-text">Zield</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-4 py-2 rounded-lg font-medium transition-colors ${
                    isActive
                      ? 'text-zcash-400'
                      : 'text-vault-400 hover:text-vault-200'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="navbar-indicator"
                      className="absolute inset-0 rounded-lg bg-zcash-500/10 border border-zcash-500/20"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Wallet Button */}
          <div className="hidden md:block">
            {isConnected ? (
              <div className="flex items-center gap-3">
                <div className="px-3 py-1.5 rounded-lg bg-vault-800 border border-vault-700">
                  <span className="text-sm text-vault-300 font-mono">
                    {shortenAddress(address || '')}
                  </span>
                </div>
                <button
                  onClick={disconnect}
                  className="btn-ghost text-sm py-2"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={connect}
                className="btn-primary text-sm py-2 flex items-center gap-2"
              >
                <Wallet className="w-4 h-4" />
                Connect Wallet
              </motion.button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-vault-800 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-vault-300" />
            ) : (
              <Menu className="w-6 h-6 text-vault-300" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden py-4 border-t border-vault-800"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive
                        ? 'text-zcash-400 bg-zcash-500/10'
                        : 'text-vault-400 hover:text-vault-200 hover:bg-vault-800'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <div className="pt-4 mt-2 border-t border-vault-800">
                {isConnected ? (
                  <button
                    onClick={disconnect}
                    className="w-full btn-secondary text-sm"
                  >
                    Disconnect ({shortenAddress(address || '')})
                  </button>
                ) : (
                  <button
                    onClick={connect}
                    className="w-full btn-primary text-sm flex items-center justify-center gap-2"
                  >
                    <Wallet className="w-4 h-4" />
                    Connect Wallet
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </nav>
  );
}

