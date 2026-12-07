'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useWalletStore from '@/store/walletStore';
import { authAPI, scoreAPI } from '@/lib/api';
import { tierColor } from '@/lib/tiers';
import Logo from '@/components/Logo';
import { LogOut, Menu, X } from 'lucide-react';
import { StellarWalletsKit, Networks } from '@creit.tech/stellar-wallets-kit';
import { FreighterModule, FREIGHTER_ID } from '@creit.tech/stellar-wallets-kit/modules/freighter';
import { AlbedoModule } from '@creit.tech/stellar-wallets-kit/modules/albedo';
import { LobstrModule } from '@creit.tech/stellar-wallets-kit/modules/lobstr';
import { xBullModule } from '@creit.tech/stellar-wallets-kit/modules/xbull';
import { WalletConnectModule, WalletConnectTargetChain } from '@creit.tech/stellar-wallets-kit/modules/wallet-connect';

const isMobile = () =>
  typeof navigator !== 'undefined' &&
  /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);

const NAV_LINKS = [
  { href: '/dashboard',   label: 'Score' },
  { href: '/circles',     label: 'Circles' },
  { href: '/loans',       label: 'Borrow' },
  { href: '/lender',      label: 'Lend' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/metrics',     label: 'Network' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { pubKey, score, isConnected, setWallet, setScore, setConnecting, isConnecting, disconnect } = useWalletStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const savedToken = localStorage.getItem('tc_token');
    const savedPubKey = localStorage.getItem('tc_pubkey');
    if (savedToken && savedPubKey && !useWalletStore.getState().isConnected) {
      setWallet(savedPubKey, savedToken, null as any);
      scoreAPI.me().then(s => setScore(s)).catch(() => disconnect());
    }

    // Initialize Wallet Kit globally on mount
    try {
      const mobile = isMobile();
      const modules: any[] = [
        new FreighterModule(),
        new AlbedoModule(),
        new LobstrModule(),
        new xBullModule(),
      ];

      // WalletConnect for mobile wallet deep-linking
      const wcProjectId = process.env.NEXT_PUBLIC_WC_PROJECT_ID;
      if (wcProjectId) {
        modules.push(new WalletConnectModule({
          projectId: wcProjectId,
          metadata: {
            name: 'TrustChain',
            description: 'Decentralized Credit Network on Stellar',
            url: window.location.origin,
            icons: ['https://trustchain.app/favicon.ico'],
          },
          allowedChains: [WalletConnectTargetChain.TESTNET],
        }));
      }

      StellarWalletsKit.init({
        network: Networks.TESTNET,
        selectedWalletId: mobile ? undefined : FREIGHTER_ID,
        modules,
      });
      StellarWalletsKit.setTheme({
        "background": "#0F1217",
        "background-secondary": "#161A21",
        "foreground-strong": "#ECEEF1",
        "foreground": "#ECEEF1",
        "foreground-secondary": "#8A929E",
        "primary": "#F3E600",
        "primary-foreground": "#07080B",
        "transparent": "transparent",
        "lighter": "#232832",
        "light": "#161A21",
        "light-gray": "#232832",
        "gray": "#3A4250",
        "danger": "#FF3B4E",
        "border": "#232832",
        "shadow": "0 24px 60px rgba(0, 0, 0, 0.7)",
        "border-radius": "2px",
        "font-family": "'IBM Plex Sans', sans-serif",
      });
    } catch (e) {
      // already initialized
    }

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // close the mobile menu on route change / Escape
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [menuOpen]);

  const handleConnect = async (pubKeyStr: string) => {
    setConnecting(true);
    setError('');
    try {
      const { nonce } = await authAPI.challenge(pubKeyStr);
      const { token, user } = await authAPI.verify(pubKeyStr, nonce);
      setWallet(pubKeyStr, token, user);

      const userScore = await scoreAPI.me();
      setScore(userScore);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Connection failed');
    } finally {
      setConnecting(false);
    }
  };

  const connectWalletsKit = useCallback(async () => {
    try {
      setConnecting(true);
      setError('');

      const { address: pubKey } = await StellarWalletsKit.authModal();
      if (!pubKey) {
        throw new Error('Wallet connection cancelled.');
      }

      await handleConnect(pubKey);
    } catch (err: any) {
      console.error('Wallet connect error:', err);
      if (err.message && !err.message.includes('closed') && !err.message.includes('cancel')) {
        setError(err.message || 'Connection failed.');
      }
    } finally {
      setConnecting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pages ask for a wallet connection with: window.dispatchEvent(new Event('tc:connect'))
  useEffect(() => {
    const onConnect = () => { if (!useWalletStore.getState().isConnected) connectWalletsKit(); };
    window.addEventListener('tc:connect', onConnect);
    return () => window.removeEventListener('tc:connect', onConnect);
  }, [connectWalletsKit]);

  const shortKey = pubKey ? `${pubKey.slice(0, 4)}…${pubKey.slice(-4)}` : '';
  const tColor = tierColor(score?.tier);

  return (
    <>
      <nav className={`tc-nav${scrolled || pathname !== '/' ? ' is-solid' : ''}`} aria-label="Main">
        <div className="container tc-nav-row">
          <Link href="/" className="tc-brand" aria-label="TrustChain home">
            <Logo />
            <span className="tc-net">Testnet</span>
          </Link>

          <div className="tc-links">
            {NAV_LINKS.map(link => {
              const active = pathname === link.href;
              return (
                <Link key={link.href} href={link.href} className={`tc-link${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="tc-right">
            {isConnected ? (
              <>
                {score && (
                  <Link href="/dashboard" className="tc-score" aria-label={`Score ${score.totalScore}, ${score.tier}`}>
                    <span className="tc-score-dot" style={{ background: tColor }} />
                    <span className="num" style={{ color: tColor }}>{score.totalScore}</span>
                    <span className="tc-score-tier">{score.tier}</span>
                  </Link>
                )}
                <button className="tc-wallet" onClick={disconnect} title="Disconnect wallet" aria-label={`Disconnect wallet ${shortKey}`}>
                  <span className="num">{shortKey}</span>
                  <LogOut size={13} aria-hidden="true" />
                </button>
              </>
            ) : (
              <button onClick={connectWalletsKit} disabled={isConnecting} className="btn btn-primary tc-connect">
                {isConnecting ? 'Connecting…' : 'Connect wallet'}
              </button>
            )}

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="tc-burger"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="tc-mobile-menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="container">
            <div className="alert alert-error" role="alert" style={{ marginBottom: 10 }}>
              {error}
              <button onClick={() => setError('')} aria-label="Dismiss error" style={{ marginLeft: 'auto', background: 'none', border: 0, color: 'inherit' }}><X size={14} /></button>
            </div>
          </div>
        )}
      </nav>

      {menuOpen && (
        <div id="tc-mobile-menu" className="tc-menu">
          {NAV_LINKS.map((link, i) => (
            <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}
              className={`tc-menu-link${pathname === link.href ? ' is-active' : ''}`}>
              <span className="num">{String(i + 1).padStart(2, '0')}</span> {link.label}
            </Link>
          ))}
          {!isConnected && (
            <button onClick={() => { setMenuOpen(false); connectWalletsKit(); }} className="btn btn-primary" style={{ marginTop: 24, width: '100%' }}>
              Connect wallet
            </button>
          )}
        </div>
      )}

      <style>{`
        .tc-nav {
          position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
          border-bottom: 1px solid transparent;
          transition: background-color .2s var(--ease-out), border-color .2s var(--ease-out);
        }
        .tc-nav.is-solid { background: rgba(7,8,11,0.92); border-bottom-color: var(--c-border); backdrop-filter: blur(8px); }
        .tc-nav-row { display: flex; align-items: center; gap: 24px; height: var(--nav-h); }
        .tc-brand { display: inline-flex; align-items: center; gap: 12px; margin-right: auto; min-height: 44px; }
        .tc-net {
          font-family: var(--font-mono); font-size: .62rem; letter-spacing: .14em; text-transform: uppercase;
          color: var(--c-secondary); border: 1px solid rgba(0,225,255,.35); padding: 2px 6px;
        }
        .tc-links { display: flex; align-items: center; gap: 2px; }
        .tc-link {
          position: relative; display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px;
          font-family: var(--font-mono); font-size: .78rem; letter-spacing: .08em; text-transform: uppercase;
          color: var(--c-text-3); transition: color .15s var(--ease-out);
        }
        .tc-link::after {
          content: ''; position: absolute; left: 12px; right: 12px; bottom: 10px; height: 1px;
          background: var(--c-primary); transform: scaleX(0); transform-origin: left; transition: transform .2s var(--ease-out);
        }
        .tc-link:hover { color: var(--c-text); }
        .tc-link:hover::after { transform: scaleX(1); }
        .tc-link.is-active { color: var(--c-primary); }
        .tc-link.is-active::after { transform: scaleX(1); }
        .tc-right { display: flex; align-items: center; gap: 8px; }
        .tc-score, .tc-wallet {
          display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 12px;
          border: 1px solid var(--c-border); background: var(--c-surface); color: var(--c-text-2);
          font-size: .8rem; transition: border-color .15s var(--ease-out), color .15s var(--ease-out);
        }
        .tc-score:hover, .tc-wallet:hover { border-color: var(--c-border-hover); color: var(--c-text); }
        .tc-score-dot { width: 6px; height: 6px; }
        .tc-score-tier { font-family: var(--font-mono); font-size: .68rem; letter-spacing: .1em; text-transform: uppercase; color: var(--c-text-3); }
        .tc-connect { min-height: 40px; padding: 8px 18px; font-size: .8rem; }
        .tc-burger {
          display: none; align-items: center; justify-content: center; width: 44px; height: 44px;
          background: none; border: 1px solid var(--c-border); color: var(--c-text);
        }
        .tc-menu {
          position: fixed; inset: var(--nav-h) 0 0 0; z-index: 999; background: var(--c-bg);
          padding: 24px 20px; display: flex; flex-direction: column; animation: slideDown .18s var(--ease-out);
        }
        .tc-menu-link {
          display: flex; align-items: baseline; gap: 16px; min-height: 56px; padding: 12px 0;
          border-bottom: 1px solid var(--c-border);
          font-family: var(--font-heading); font-size: 1.5rem; font-weight: 600; text-transform: uppercase; color: var(--c-text);
        }
        .tc-menu-link .num { font-size: .75rem; color: var(--c-text-3); }
        .tc-menu-link.is-active { color: var(--c-primary); }
        @media (max-width: 1024px) {
          .tc-links { display: none; }
          .tc-burger { display: inline-flex; }
        }
        @media (max-width: 640px) {
          .tc-score, .tc-net { display: none; }
          .tc-connect { padding: 8px 12px; }
        }
        @media (max-width: 380px) {
          .tc-wallet { padding: 0 8px; }
        }
      `}</style>
    </>
  );
}
