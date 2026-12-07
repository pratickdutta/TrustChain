import type { Metadata, Viewport } from 'next';
import './globals.css';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'TrustChain — Peer-vouched credit scores on Stellar',
  description: 'Get vouched for by people who know you, earn a 0–1000 credit score on Stellar, and borrow from community lending pools.',
  keywords: ['Stellar', 'blockchain', 'DeFi', 'micro-credit', 'TrustChain', 'social credit'],
  openGraph: {
    title: 'TrustChain — Peer-vouched credit scores on Stellar',
    description: 'Your trust circle becomes a 0–1000 credit score. Borrow from community pools on Stellar.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#07080B',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <div style={{ flex: 1 }}>{children}</div>
          <Footer />
        </div>
      </body>
    </html>
  );
}
