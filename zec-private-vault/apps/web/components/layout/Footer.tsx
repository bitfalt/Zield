'use client';

import { Shield, Github, Twitter, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-vault-800/50 bg-vault-950/50 mt-auto">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo & Description */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-zcash-500/20">
                <Shield className="w-4 h-4 text-zcash-400" />
              </div>
              <span className="font-semibold text-vault-200">Zield</span>
            </div>
            <span className="text-sm text-vault-500">
              Privacy-first yield vault
            </span>
          </div>

          {/* Links */}
          <div className="flex items-center gap-6">
            <Link
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-vault-500 hover:text-vault-300 transition-colors"
            >
              <Github className="w-5 h-5" />
            </Link>
            <Link
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-vault-500 hover:text-vault-300 transition-colors"
            >
              <Twitter className="w-5 h-5" />
            </Link>
            <Link
              href="/docs"
              className="text-sm text-vault-500 hover:text-vault-300 transition-colors flex items-center gap-1"
            >
              Docs
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-vault-400">All systems operational</span>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-6 pt-6 border-t border-vault-800/50 text-center">
          <p className="text-xs text-vault-600">
            Built for ETH Global Hackathon 2024. Not audited - use at your own
            risk.
          </p>
        </div>
      </div>
    </footer>
  );
}

