'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import useWalletStore from '@/store/walletStore';
import { lenderAPI } from '@/lib/api';
import { tierColor, tierLabel } from '@/lib/tiers';

type Tab = 'settings' | 'inbox' | 'portfolio';

function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      style={{
        width: 52, height: 28, flexShrink: 0, position: 'relative', cursor: 'pointer',
        background: checked ? 'var(--c-primary)' : 'var(--c-bg-alt)',
        border: `1px solid ${checked ? 'var(--c-primary)' : 'var(--c-border-hover)'}`,
        borderRadius: 'var(--radius-sm)',
      }}>
      <span style={{
        position: 'absolute', top: 3, left: checked ? 27 : 3, width: 20, height: 20,
        background: checked ? 'var(--c-btn-text)' : 'var(--c-text-3)',
        transition: 'left 0.15s var(--ease-out)',
      }} />
    </button>
  );
}

const fmt = (v: any) => (v === undefined || v === null ? '—' : v);

export default function LenderPage() {
  const { isConnected } = useWalletStore();
  const [tab, setTab] = useState<Tab>('settings');
  const [settings, setSettings] = useState({ isLender: false, maxExposure: 500, manualReview: false, minBorrowerScore: 300 });
  const [inbox, setInbox] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deciding, setDeciding] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!isConnected) { setLoading(false); return; }
    load();
  }, [isConnected]);

  async function load() {
    setLoading(true);
    try {
      const s = await lenderAPI.getSettings();
      setSettings(s);
      if (s.isLender) {
        // Load inbox and portfolio independently — inbox may 403 if not in manual review mode
        try {
          const i = await lenderAPI.inbox();
          setInbox(i);
        } catch (_) { setInbox([]); }
        try {
          const p = await lenderAPI.portfolio();
          setPortfolio(p);
        } catch (_) { setPortfolio(null); }
      } else {
        setInbox([]);
        setPortfolio(null);
      }
    } catch (e: any) {
      console.error('Lender Gateway load error:', e.message);
    }
    setLoading(false);
  }

  async function saveSettings(customSettings?: any) {
    const toSave = customSettings || settings;
    setSaving(true);
    setMsg('');
    try {
      await lenderAPI.updateSettings(toSave);
      setMsg('Settings saved successfully!');
      await load();
    } catch (e: any) {
      setMsg('Error saving: ' + e.message);
    }
    setSaving(false);
  }

  async function toggleLenderMode() {
    const newIsLender = !settings.isLender;
    setSettings(s => ({ ...s, isLender: newIsLender }));
    await saveSettings({ ...settings, isLender: newIsLender });
  }

  async function decide(loanId: string, decision: 'APPROVE' | 'REJECT') {
    setDeciding(loanId);
    try {
      await lenderAPI.decide(loanId, decision);
      setInbox(prev => prev.filter(l => l.id !== loanId));
    } catch (e: any) { setMsg(e.message); }
    setDeciding(null);
  }

  if (!isConnected) return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">Lending</span>
            <h1>Lender</h1>
            <p>Set your lending limits, review loan requests and track what you have lent.</p>
          </div>
        </header>
        <div className="glass-card" style={{ padding: 32, maxWidth: 560 }}>
          <p style={{ color: 'var(--c-text-2)', marginBottom: 20 }}>Connect a Stellar wallet to manage your lender account.</p>
          <button className="btn btn-primary" onClick={() => window.dispatchEvent(new Event('tc:connect'))}>Connect wallet</button>
        </div>
      </main>
    </div>
  );

  const pending = inbox.filter(l => l.status === 'PENDING_LENDER');
  const history = inbox.filter(l => l.status !== 'PENDING_LENDER');

  const TABS: { key: Tab; label: string }[] = [
    { key: 'settings', label: 'Settings' },
    { key: 'inbox', label: `Inbox${inbox.length > 0 ? ` (${inbox.length})` : ''}` },
    { key: 'portfolio', label: 'Portfolio' },
  ];

  const kpis = [
    { label: 'Capital lent', value: portfolio ? `${fmt(portfolio.totalLent)} XLM` : '—', color: 'var(--c-text)' },
    { label: 'Capital returned', value: portfolio ? `${fmt(portfolio.totalReturned)} XLM` : '—', color: 'var(--c-text)' },
    { label: 'Interest earned', value: portfolio ? `${portfolio.totalInterestEarned || '0.00'} XLM` : '—', color: 'var(--c-secondary)' },
    { label: 'Active loans', value: portfolio ? fmt(portfolio.activeLoans) : '—', color: 'var(--c-text)' },
    { label: 'Repayment rate', value: portfolio ? `${fmt(portfolio.repaymentRate)}%` : '—', color: portfolio ? (portfolio.repaymentRate >= 80 ? 'var(--c-success)' : 'var(--c-danger)') : 'var(--c-text)' },
    { label: 'Defaulted', value: portfolio ? fmt(portfolio.defaultedLoans) : '—', color: portfolio && portfolio.defaultedLoans > 0 ? 'var(--c-danger)' : 'var(--c-text)' },
  ];

  const rowCard: React.CSSProperties = { padding: 16, background: 'var(--c-surface-2)', border: '1px solid var(--c-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 };
  const fieldLabel: React.CSSProperties = { fontSize: '0.8rem', fontWeight: 600, color: 'var(--c-text-2)', marginBottom: 8, display: 'block' };

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">Lending</span>
            <h1>Lender</h1>
            <p>Set your lending limits, review loan requests and track what you have lent.</p>
          </div>
          <div>
            <button className="btn btn-primary" onClick={() => saveSettings()} disabled={saving}>
              {saving ? 'Saving' : 'Save settings'}
            </button>
          </div>
        </header>

        <div role="tablist" aria-label="Lender sections" style={{ display: 'flex', gap: 8, marginBottom: 28, flexWrap: 'wrap' }}>
          {TABS.map(t => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={`btn ${tab === t.key ? 'btn-secondary' : 'btn-ghost'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {msg && (
          <div role="status" className={`alert ${msg.includes('!') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: 20 }}>
            {msg}
          </div>
        )}

        {loading && <p className="loader-line" style={{ marginBottom: 20 }}>Loading your lender account</p>}

        {/* ── SETTINGS ── */}
        {tab === 'settings' && (
          <section className="glass-card" style={{ padding: 28, maxWidth: 680 }} aria-labelledby="lender-config">
            <h2 id="lender-config" style={{ fontSize: '1.1rem', marginBottom: 20 }}>Lender configuration</h2>

            <div style={{ ...rowCard, marginBottom: 20 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{settings.isLender ? 'Registered as a lender' : 'Become a lender'}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--c-text-2)' }}>Let borrowers send loan applications directly to you.</div>
              </div>
              <Switch checked={settings.isLender} onChange={toggleLenderMode} label="Registered as a lender" />
            </div>

            {settings.isLender && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label htmlFor="max-exposure" style={fieldLabel}>Max capital exposure (XLM)</label>
                  <input id="max-exposure" type="number" className="input num" value={settings.maxExposure}
                    onChange={e => setSettings(s => ({ ...s, maxExposure: parseFloat(e.target.value) }))}
                    min={10} max={100000} placeholder="e.g. 5000" />
                </div>

                <div>
                  <label htmlFor="min-score" style={fieldLabel}>Minimum borrower score</label>
                  <input id="min-score" type="number" className="input num" value={settings.minBorrowerScore}
                    onChange={e => setSettings(s => ({ ...s, minBorrowerScore: parseInt(e.target.value) }))}
                    min={0} max={1000} placeholder="e.g. 450" />
                  <div style={{ fontSize: '0.75rem', color: 'var(--c-text-3)', marginTop: 6 }}>
                    Borrowers below this score cannot apply to you.
                  </div>
                </div>

                <div style={rowCard}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>Manual review</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--c-text-2)' }}>
                      {settings.manualReview
                        ? 'You approve or reject each application.'
                        : 'The smart contract approves eligible borrowers automatically.'}
                    </div>
                  </div>
                  <Switch checked={settings.manualReview} onChange={() => setSettings(s => ({ ...s, manualReview: !s.manualReview }))} label="Manual review" />
                </div>
              </div>
            )}
          </section>
        )}

        {/* ── INBOX ── */}
        {tab === 'inbox' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {!settings.isLender ? (
              <div className="glass-card" style={{ padding: 28 }}>
                <p style={{ color: 'var(--c-text-2)', marginBottom: 16 }}>Register as a lender to receive loan applications.</p>
                <button className="btn btn-primary" onClick={() => setTab('settings')}>Open settings</button>
              </div>
            ) : !settings.manualReview ? (
              <div className="glass-card" style={{ padding: 28 }}>
                <p style={{ color: 'var(--c-text-2)', marginBottom: 16 }}>Manual review is off, so the smart contract approves applications automatically. Turn it on to review them here.</p>
                <button className="btn btn-primary" onClick={() => setTab('settings')}>Open settings</button>
              </div>
            ) : inbox.length === 0 ? (
              <div className="glass-card" style={{ padding: 28 }}>
                <p style={{ color: 'var(--c-text-2)' }}>No applications yet. Borrowers who pick you as their lender will appear here.</p>
              </div>
            ) : (
              <>
                <section aria-labelledby="pending-h">
                  <div style={{ marginBottom: 14 }}>
                    <span className="eyebrow">Needs a decision</span>
                    <h2 id="pending-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Pending applications ({pending.length})</h2>
                  </div>
                  {pending.length === 0 ? (
                    <div className="glass-card" style={{ padding: 24, color: 'var(--c-text-3)' }}>No pending applications right now.</div>
                  ) : (
                    <div className="glass-card" style={{ overflowX: 'auto' }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Amount</th><th>Purpose</th><th>Borrower</th><th>Score</th><th>Tier</th><th>Term</th><th>Applied</th><th style={{ textAlign: 'right' }}>Decision</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pending.map(loan => (
                            <tr key={loan._id}>
                              <td className="num" style={{ color: 'var(--c-text)' }}>{loan.amount} XLM</td>
                              <td style={{ textTransform: 'capitalize' }}>{loan.purpose?.replace(/_/g, ' ')}</td>
                              <td>{loan.borrowerName}</td>
                              <td className="num" style={{ color: 'var(--c-primary)' }}>{loan.borrowerScore}</td>
                              <td className="num" style={{ color: tierColor(loan.borrowerTier) }}>{tierLabel(loan.borrowerTier)}</td>
                              <td className="num">{loan.durationDays} days</td>
                              <td className="num">{new Date(loan.createdAt).toLocaleDateString()}</td>
                              <td>
                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                  <button className="btn btn-danger" onClick={() => decide(loan._id, 'REJECT')} disabled={deciding === loan._id}>Decline</button>
                                  <button className="btn btn-primary" onClick={() => decide(loan._id, 'APPROVE')} disabled={deciding === loan._id}>Approve</button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {history.length > 0 && (
                  <section aria-labelledby="history-h">
                    <div style={{ marginBottom: 14 }}>
                      <span className="eyebrow">Past decisions</span>
                      <h2 id="history-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Review history ({history.length})</h2>
                    </div>
                    <div className="glass-card" style={{ overflowX: 'auto' }}>
                      <table className="data-table">
                        <thead>
                          <tr><th>Amount</th><th>Purpose</th><th>Borrower</th><th>Applied</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                          {history.map(loan => (
                            <tr key={loan._id}>
                              <td className="num" style={{ color: 'var(--c-text)' }}>{loan.amount} XLM</td>
                              <td style={{ textTransform: 'capitalize' }}>{loan.purpose?.replace(/_/g, ' ')}</td>
                              <td>{loan.borrowerName}</td>
                              <td className="num">{new Date(loan.createdAt).toLocaleDateString()}</td>
                              <td><span className={`badge ${loan.status === 'REJECTED' ? 'badge-danger' : 'badge-success'}`}>{loan.status === 'REJECTED' ? 'Declined' : 'Approved'}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* ── PORTFOLIO ── */}
        {tab === 'portfolio' && (
          <section aria-labelledby="portfolio-h">
            <div style={{ marginBottom: 14 }}>
              <span className="eyebrow">Your lending</span>
              <h2 id="portfolio-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Portfolio</h2>
            </div>
            {!portfolio && !loading && (
              <p style={{ color: 'var(--c-text-2)', marginBottom: 16 }}>
                {settings.isLender ? 'Portfolio figures could not be loaded.' : 'Register as a lender in Settings to see your portfolio.'}
              </p>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 1, background: 'var(--c-border)', border: '1px solid var(--c-border)' }}>
              {kpis.map(k => (
                <div key={k.label} style={{ background: 'var(--c-surface)', padding: '20px 20px 22px' }}>
                  <span className="eyebrow">{k.label}</span>
                  <div className="num" style={{ fontSize: '1.7rem', fontWeight: 700, color: k.color, marginTop: 10 }}>{k.value}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
