import Link from 'next/link';
import Logo from '@/components/Logo';

const APP_LINKS = [
  { href: '/dashboard', label: 'Your score' },
  { href: '/circles', label: 'Trust circles' },
  { href: '/loans', label: 'Borrow' },
  { href: '/lender', label: 'Lend' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/metrics', label: 'Network stats' },
];

export default function Footer() {
  return (
    <footer className="tc-footer">
      <div className="container">
        <div className="tc-footer-grid">
          <div>
            <Logo />
            <p className="tc-footer-blurb">
              Peer-vouched credit scores and micro-loans on the Stellar testnet.
            </p>
            <Link href="/about" className="link" style={{ fontSize: '.9rem' }}>About TrustChain</Link>
          </div>

          <nav aria-label="App">
            <div className="eyebrow" style={{ marginBottom: 14 }}>App</div>
            <ul className="tc-footer-list">
              {APP_LINKS.map(l => <li key={l.href}><Link href={l.href} className="tc-footer-link">{l.label}</Link></li>)}
            </ul>
          </nav>

          <div>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Contact</div>
            <ul className="tc-footer-list">
              <li style={{ color: 'var(--c-text-2)' }}>Built by Pratick Dutta</li>
              <li><a href="mailto:pratickdutta006@gmail.com" className="tc-footer-link">pratickdutta006@gmail.com</a></li>
              <li><a href="https://github.com/pratickdutta" target="_blank" rel="noopener noreferrer" className="tc-footer-link">github.com/pratickdutta</a></li>
            </ul>
          </div>
        </div>

        <div className="tc-footer-bar">
          <span>© {new Date().getFullYear()} TrustChain</span>
          <span className="num">NETWORK: STELLAR TESTNET</span>
        </div>
      </div>

      <style>{`
        .tc-footer { border-top: 1px solid var(--c-border); background: var(--c-bg); padding: 64px 0 28px; position: relative; z-index: 10; }
        .tc-footer-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 48px; margin-bottom: 48px; }
        .tc-footer-blurb { color: var(--c-text-3); font-size: .9rem; margin: 16px 0 14px; max-width: 34ch; }
        .tc-footer-list { list-style: none; display: flex; flex-direction: column; gap: 4px; font-size: .9rem; }
        .tc-footer-link { display: inline-flex; align-items: center; min-height: 32px; color: var(--c-text-3); transition: color .15s var(--ease-out); }
        .tc-footer-link:hover { color: var(--c-primary); }
        .tc-footer-bar {
          display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
          padding-top: 20px; border-top: 1px solid var(--c-border);
          font-family: var(--font-mono); font-size: .72rem; letter-spacing: .08em; color: var(--c-muted);
        }
        @media (max-width: 768px) {
          .tc-footer-grid { grid-template-columns: 1fr; gap: 32px; }
          .tc-footer-link { min-height: 44px; }
        }
      `}</style>
    </footer>
  );
}
