'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ScoreGauge from '@/components/ScoreGauge';
import useWalletStore from '@/store/walletStore';
import { usersAPI, scoreAPI, stellarAPI, loansAPI } from '@/lib/api';
import { tierColor, tierLabel } from '@/lib/tiers';
import { ChevronRight, RefreshCw } from 'lucide-react';

const QUICK_ACTIONS = [
  { href: '/circles',     label: 'Trust circles', desc: 'Join circles and vouch for peers' },
  { href: '/loans',       label: 'Loans',         desc: 'Request or repay micro-loans' },
  { href: '/leaderboard', label: 'Leaderboard',   desc: 'See top-ranked users' },
];

const STEPS = [
  { title: 'Join a circle', desc: 'Join a trust circle and start building your trust score (T).' },
  { title: 'Vouch for peers', desc: 'Vouch for people you know. Vouching raises both scores.' },
  { title: 'Borrow', desc: 'Once your score reaches 450, request a loan and repay it on time.' },
];

const PAGE_CSS = `
  .db-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; align-items: start; }
  .db-col { display: flex; flex-direction: column; gap: 20px; }
  .db-panel { padding: 24px; }
  .db-panel h2 { font-size: 1.1rem; margin-bottom: 16px; display: flex; flex-direction: column; gap: 6px; }
  .db-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 10px 0; border-top: 1px solid var(--c-border); font-size: 0.85rem; color: var(--c-text-2); }
  .db-big { font-family: var(--font-mono); font-size: 1.75rem; color: var(--c-text); font-variant-numeric: tabular-nums; line-height: 1.1; }
  .db-small { font-family: var(--font-mono); font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--c-text-3); }
  .db-balances { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
  .db-balances > div { padding: 4px 0; }
  .db-balances > div + div { border-left: 1px solid var(--c-border); padding-left: 20px; }
  .db-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top: 20px; }
  .db-action { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 20px; color: var(--c-text); }
  .db-action strong { display: block; font-family: var(--font-heading); text-transform: uppercase; letter-spacing: 0.04em; font-size: 0.95rem; margin-bottom: 2px; }
  .db-action span { font-size: 0.8rem; color: var(--c-text-3); }
  .db-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px; }
  .db-steps h3 { font-size: 0.95rem; margin-bottom: 4px; }
  .db-steps p { font-size: 0.82rem; color: var(--c-text-2); line-height: 1.55; }
  .db-section { margin-top: 20px; }
  .db-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; }
  .db-head h2 { font-size: 1.1rem; display: flex; flex-direction: column; gap: 6px; }
  .db-actions-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .db-center { display: flex; align-items: center; justify-content: center; min-height: 60vh; }
`;

export default function DashboardPage() {
  const { pubKey, score, token, setScore, setUser, disconnect, isConnected } = useWalletStore();
  const router = useRouter();
  const [stellarAccount, setStellarAccount] = useState<any>(null);
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('tc_token');
    const savedPubKey = localStorage.getItem('tc_pubkey');
    if (!savedToken || !savedPubKey) {
      setLoading(false);
      return;
    }
    load(savedPubKey);
  }, [isConnected]);

  async function load(pk?: string) {
    setLoading(true);
    const pubKeyToUse = pk || pubKey || localStorage.getItem('tc_pubkey') || '';

    try {
      // 1. Fetch fast internal API data first
      const [userData, userScore, userLoans] = await Promise.all([
        usersAPI.me(),
        scoreAPI.me(),
        loansAPI.list(),
      ]);

      setUser(userData);
      setScore(userScore);
      setLoans(userLoans);

      // Stop the global loading screen immediately so the user sees the dashboard
      setLoading(false);

      // 2. Fetch the slower Stellar blockchain data in the background
      try {
        const stellar = await stellarAPI.account(pubKeyToUse);
        setStellarAccount(stellar);
      } catch (err) {
        console.error('Failed to load Stellar account data', err);
        // We can set a fallback or leave it null. The UI handles null gracefully.
      }

    } catch (err: any) {
      if (err.message?.includes('token') || err.message?.includes('401')) {
        // We're silently letting it fail. `isConnected` remains whatever.
        disconnect();
      }
      setLoading(false);
    }
  }

  async function recalculate() {
    setRecalculating(true);
    try {
      const s = await scoreAPI.recalculate();
      setScore(s);
    } catch (e) {}
    setRecalculating(false);
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh' }}>
        <Navbar />
        <style>{PAGE_CSS}</style>
        <main id="main" className="container page-content">
          <div className="db-center">
            <p className="loader-line" role="status">Loading your account</p>
          </div>
        </main>
      </div>
    );
  }

  // Not connected UI
  if (!isConnected) {
    return (
      <div style={{ minHeight: '100vh' }}>
        <Navbar />
        <style>{PAGE_CSS}</style>
        <main id="main" className="container page-content">
          <div className="db-center">
            <div className="glass-card db-panel" style={{ maxWidth: 480, width: '100%', padding: 32 }}>
              <span className="eyebrow">Dashboard</span>
              <h1 style={{ fontSize: '1.6rem', margin: '10px 0 12px' }}>Connect a wallet</h1>
              <p style={{ color: 'var(--c-text-2)', marginBottom: 24 }}>
                Connect a Stellar wallet to see your score, balances and loans.
              </p>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('tc:connect'))}
                className="btn btn-primary"
              >
                Connect wallet
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const activeLoan = loans.find(l => ['APPROVED', 'DISBURSED', 'REPAYING'].includes(l.status));
  const totalRepaid = loans.filter(l => l.status === 'REPAID').length;
  const shortKey = pubKey ? `${pubKey.slice(0, 6)}...${pubKey.slice(-6)}` : '';
  const explorerUrl = `https://stellar.expert/explorer/testnet/account/${pubKey}`;
  const eligible = !!score && score.totalScore >= 450;

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <style>{PAGE_CSS}</style>
      <main id="main" className="container page-content">

        <header className="page-header">
          <div>
            <span className="eyebrow">Dashboard</span>
            <h1>Your score</h1>
            <p>
              Wallet{' '}
              <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="link num">{shortKey}</a>
              {' '}on Stellar testnet.
            </p>
          </div>
          <div className="db-actions-row">
            {pubKey === 'GAXY2BE75O3RAWQI3JJBDSNARQZTZE2C32IMGGNJFMZAUARTDVNTMGMT' && (
              <button
                onClick={async () => {
                  setRecalculating(true);
                  try {
                    const res = await scoreAPI.devBoost();
                    setScore(res.score);
                  } catch(e){}
                  setRecalculating(false);
                }}
                className="btn btn-ghost">
                [DEV] Boost to 800
              </button>
            )}
            <button onClick={recalculate} disabled={recalculating} className="btn btn-ghost">
              <RefreshCw size={16} className={recalculating ? 'animate-spin' : ''} aria-hidden="true" />
              {recalculating ? 'Syncing' : 'Sync score'}
            </button>
          </div>
        </header>

        <div className="db-grid">

          {/* Score */}
          <section className="glass-card db-panel" aria-labelledby="score-h">
            <h2 id="score-h">
              <span className="eyebrow">Trust / Behavior / Activity</span>
              Score breakdown
            </h2>

            {score ? (
              <ScoreGauge
                totalScore={score.totalScore}
                trustScore={score.trustScore}
                behaviorScore={score.behaviorScore}
                activityScore={score.activityScore}
                tier={score.tier}
                size="lg"
              />
            ) : (
              <div className="skeleton" style={{ height: 280 }} />
            )}

            {score && (
              <div className="db-row" style={{ marginTop: 20 }}>
                <span>{tierLabel(score.tier)} tier, next tier at</span>
                <span className="num" style={{ color: tierColor(score.tier) }}>
                  {score.tier === 'platinum' ? 'MAX' :
                   score.tier === 'gold' ? '900' :
                   score.tier === 'silver' ? '750' :
                   score.tier === 'bronze' ? '600' :
                   score.tier === 'building' ? '450' : '300'}
                </span>
              </div>
            )}
          </section>

          <div className="db-col">

            {/* Stellar account */}
            <section className="glass-card db-panel" aria-labelledby="bal-h">
              <h2 id="bal-h">
                <span className="eyebrow">On-chain</span>
                Balances
              </h2>
              {stellarAccount ? (
                <div className="db-balances">
                  <div>
                    <div className="db-small">XLM</div>
                    <div className="db-big" style={{ color: 'var(--c-secondary)' }}>{(stellarAccount.xlmBalance || 0).toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="db-small">TRUST</div>
                    <div className="db-big">{stellarAccount.trustBalance || 0}</div>
                  </div>
                </div>
              ) : (
                <div className="skeleton" style={{ height: 64 }} />
              )}

              <div className="db-actions-row" style={{ marginTop: 20 }}>
                <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="link num">
                  View on Stellar Expert
                </a>
                {stellarAccount && !stellarAccount.exists && (
                  <a href={`https://friendbot.stellar.org?addr=${pubKey}`} target="_blank" rel="noopener noreferrer"
                    className="link num">
                    Fund with Friendbot
                  </a>
                )}
              </div>

              {stellarAccount && !stellarAccount.exists && (
                <div className="alert alert-warning" style={{ marginTop: 16 }}>
                  This account is not active on testnet yet. Fund it with Friendbot to use the app.
                </div>
              )}
            </section>

            {/* Active loan / CTA */}
            <section className="glass-card db-panel" aria-labelledby="loan-h">
              <h2 id="loan-h">
                <span className="eyebrow">Borrowing</span>
                Active loan
              </h2>

              {activeLoan ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
                    <div>
                      <div className="db-big">${activeLoan.amount}</div>
                      <div className="db-small" style={{ marginTop: 6 }}>{activeLoan.purpose.replace(/_/g, ' ')}</div>
                    </div>
                    <span className={`badge badge-${activeLoan.status === 'REPAID' ? 'success' : 'warning'}`}>
                      {activeLoan.status}
                    </span>
                  </div>

                  <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--c-text-2)' }}>
                    <span className="num">Repaid ${activeLoan.repaidAmount} of ${activeLoan.amount}</span>
                    <span className="num" style={{ color: 'var(--c-secondary)' }}>{Math.round((activeLoan.repaidAmount / activeLoan.amount) * 100)}%</span>
                  </div>
                  <div className="progress-bar"><div className="progress-fill" style={{ width: `${(activeLoan.repaidAmount / activeLoan.amount) * 100}%` }} /></div>

                  <div className="db-row" style={{ marginTop: 16 }}>
                    <span>Due date</span>
                    <span className="num">{new Date(activeLoan.dueDate).toLocaleDateString()}</span>
                  </div>

                  <a href="/loans" className="btn btn-primary" style={{ marginTop: 8 }}>
                    Repay loan <ChevronRight size={16} aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div>
                  <p style={{ color: 'var(--c-text-2)', fontSize: '0.9rem', marginBottom: 16 }}>
                    {eligible
                      ? 'You have no active loan. Your score qualifies you to borrow.'
                      : 'You need a score of 450 to borrow. Join circles and vouch for peers to raise it.'}
                  </p>
                  <a href="/loans" className={`btn ${eligible ? 'btn-primary' : 'btn-ghost'}`}>
                    {eligible ? 'Request a loan' : 'See requirements'}
                    <ChevronRight size={16} aria-hidden="true" />
                  </a>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Quick links */}
        <nav className="db-actions" aria-label="Quick links">
          {QUICK_ACTIONS.map(action => (
            <a key={action.href} href={action.href} className="glass-card db-action">
              <div>
                <strong>{action.label}</strong>
                <span>{action.desc}</span>
              </div>
              <ChevronRight size={16} aria-hidden="true" />
            </a>
          ))}
          <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="glass-card db-action">
            <div>
              <strong>Stellar Expert</strong>
              <span>View this wallet on-chain</span>
            </div>
            <ChevronRight size={16} aria-hidden="true" />
          </a>
        </nav>

        {/* Loan history */}
        {loans.length > 0 && (
          <section className="glass-card db-panel db-section" aria-labelledby="hist-h">
            <div className="db-head">
              <h2 id="hist-h">
                <span className="eyebrow">History</span>
                Recent loans
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span className="db-small">{loans.length} total / {totalRepaid} repaid</span>
                <a href="/loans" className="link num">All loans</a>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Amount</th><th>Purpose</th><th>Status</th><th>Due</th><th>Repaid</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.slice(0, 5).map(loan => (
                    <tr key={loan._id}>
                      <td className="num" style={{ color: 'var(--c-text)' }}>${loan.amount}</td>
                      <td style={{ textTransform: 'capitalize' }}>{loan.purpose.replace(/_/g, ' ')}</td>
                      <td>
                        <span className={`badge ${loan.status === 'REPAID' ? 'badge-success' : loan.status === 'DEFAULTED' ? 'badge-danger' : 'badge-primary'}`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="num">{new Date(loan.dueDate).toLocaleDateString()}</td>
                      <td>
                        {(() => {
                          const totalOwed = loan.amount + (loan.amount * (loan.feePercent || 0) / 100);
                          const progress = Math.min(100, (loan.repaidAmount / totalOwed) * 100);
                          return (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-bar" style={{ width: 60, height: 4 }}>
                                <div className="progress-fill" style={{ width: `${progress}%` }} />
                              </div>
                              <span className="num" style={{ fontSize: '0.75rem' }}>${loan.repaidAmount} / ${totalOwed.toFixed(2)}</span>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* How it works */}
        <section className="glass-card db-panel db-section" aria-labelledby="how-h">
          <h2 id="how-h">
            <span className="eyebrow">Guide</span>
            How your score grows
          </h2>
          <ol className="db-steps" style={{ listStyle: 'none' }}>
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <div className="db-small" style={{ marginBottom: 6 }}>Step {i + 1}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

      </main>
    </div>
  );
}
