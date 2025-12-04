import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from '@/providers/Providers';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-geist-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
});

export const metadata: Metadata = {
  title: 'Zield | Private ZEC Yield Vault',
  description: 'Privacy-preserving yield vault for Zcash holders using Aztec and Ztarknet',
  keywords: ['Zcash', 'Aztec', 'Starknet', 'DeFi', 'Privacy', 'Yield Vault'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased min-h-screen flex flex-col`}
      >
        <Providers>
          {/* Background effects */}
          <div className="fixed inset-0 -z-10">
            <div className="absolute inset-0 bg-vault-950" />
            <div className="absolute inset-0 bg-grid-pattern opacity-30" />
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-zcash-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-aztec-primary/10 rounded-full blur-3xl" />
            <div className="absolute top-1/2 right-1/3 w-64 h-64 bg-ztarknet-primary/10 rounded-full blur-3xl" />
          </div>

          <Navbar />
          <main className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}

