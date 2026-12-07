'use client';
import { Fragment, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import useWalletStore from '@/store/walletStore';
import { loansAPI, lenderAPI, poolsAPI, scoreAPI, stellarAPI } from '@/lib/api';
import { tierColor } from '@/lib/tiers';
import { X } from 'lucide-react';

const LOAN_TIERS = [
  { tier: 'Bronze', id: 'bronze', minScore: 450, maxAmount: 50, duration: '14 days', fee: '2%' },
  { tier: 'Silver', id: 'silver', minScore: 600, maxAmount: 200, duration: '30 days', fee: '1.5%' },
  { tier: 'Gold', id: 'gold', minScore: 750, maxAmount: 1000, duration: '90 days', fee: '1%' },
  { tier: 'Platinum', id: 'platinum', minScore: 900, maxAmount: 5000, duration: '180 days', fee: '0.5%' },
];

const PURPOSES = [
  { value: 'working_capital', label: 'Working capital' },
  { value: 'education', label: 'Education' },
  { value: 'medical', label: 'Medical' },
  { value: 'agriculture', label: 'Agriculture' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'other', label: 'Other' },
];

const PENALTIES = [
  { title: 'TRUST balance burned', desc: 'If you default, your entire TRUST token balance is burned.' },
  { title: 'Your vouchers are penalised', desc: 'Every peer who vouched for you loses 100 TRUST and takes a 40 point BehaviorScore penalty.' },
  { title: 'Your score drops', desc: 'Your BehaviorScore falls by 150 points, which will likely lower your tier and lock you out of future loans.' },
];

const fieldLabel: React.CSSProperties = { display: 'block', marginBottom: 8, fontSize: '0.85rem', fontWeight: 500 };
const specLine: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--c-text-3)', marginTop: 4 };
const sectionHead: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 };
const sectionTitle: React.CSSProperties = { fontSize: '1.1rem' };

function statusBadge(status: string): string {
  if (status === 'REPAID') return 'badge-success';
  if (status === 'DEFAULTED' || status === 'REJECTED') return 'badge-danger';
  if (status === 'PENDING') return 'badge-warning';
  if (['APPROVED', 'DISBURSED', 'REPAYING'].includes(status)) return 'badge-live';
  return 'badge-muted';
}

function connectWallet() {
  window.dispatchEvent(new Event('tc:connect'));
}

export default function LoansPage() {
  const { score, isConnected } = useWalletStore();
  const [eligibilityModal, setEligibilityModal] = useState(false);
  const router = useRouter();
  const [loans, setLoans] = useState<any[]>([]);
  const [form, setForm] = useState({ amount: '', purpose: 'working_capital', durationDays: 14 });
  const [fundingSource, setFundingSource] = useState<'defi' | 'individual' | 'pool'>('defi');
  const [selectedLender, setSelectedLender] = useState<any>(null);
  const [selectedPool, setSelectedPool] = useState<any>(null);
  const [lenders, setLenders] = useState<any[]>([]);
  const [pools, setPools] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [repayingId, setRepayingId] = useState<string | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [tab, setTab] = useState<'request' | 'history'>('request');
  const [txStep, setTxStep] = useState(0);
  const [gaslessMode, setGaslessMode] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('tc_token');
    const savedPubKey = localStorage.getItem('tc_pubkey');
    if (!savedToken || !savedPubKey) {
      setLoading(false);
      return;
    }
    load();
  }, [isConnected]);

  async function load() {
    setLoading(true);
    try {
      const [userLoans, globalStats, lenderList, poolList] = await Promise.all([
        loansAPI.list(), loansAPI.globalStats(), lenderAPI.browse(), poolsAPI.browse()
      ]);
      setLoans(userLoans);
      setStats(globalStats);
      setLenders(lenderList);
      setPools(poolList);
    } catch (err) {}

    // Ensure score is loaded even if wallet store hasn't hydrated yet
    if (!score) {
      try {
        const freshScore = await scoreAPI.me();
        useWalletStore.getState().setScore(freshScore);
      } catch (_) {}
    }
    setLoading(false);
  }

  async function requestLoan() {
    if (!form.amount || !form.purpose) return;
    if (fundingSource === 'individual' && !selectedLender) {
      setMsg({ text: 'Please select a lender from the list.', type: 'error' }); return;
    }
    if (fundingSource === 'pool' && !selectedPool) {
      setMsg({ text: 'Please select a Trust Pool from the list.', type: 'error' }); return;
    }
    setSubmitting(true);
    setTxStep(1);

    // Simulate transaction steps for better visual UX
    const step2Timer = setTimeout(() => setTxStep(2), 1200);
    const step3Timer = setTimeout(() => setTxStep(3), 2800);

    try {
      const result = await loansAPI.request({
        amount: parseFloat(form.amount),
        purpose: form.purpose,
        durationDays: form.durationDays,
        fundingSource,
        lenderKey: fundingSource === 'individual' ? selectedLender?.pubKey : undefined,
        poolId: fundingSource === 'pool' ? selectedPool?.id : undefined,
      });

      setTxStep(4); // Success step
      clearTimeout(step2Timer); clearTimeout(step3Timer);
      await new Promise(resolve => setTimeout(resolve, 800)); // Show success briefly

      setMsg({ text: result.message, type: 'success' });
      setForm({ amount: '', purpose: 'working_capital', durationDays: 14 });
      setSelectedLender(null); setSelectedPool(null);
      load();
      setTab('history');
    } catch (err: any) {
      clearTimeout(step2Timer); clearTimeout(step3Timer);
      setMsg({ text: err.message, type: 'error' });
    }
    setSubmitting(false);
    setTxStep(0);
  }

  async function repayLoan(loanId: string) {
    if (!repayAmount) return;
    try {
      const result = await loansAPI.repay(loanId, parseFloat(repayAmount));
      setMsg({ text: result.message, type: 'success' });
      setRepayingId(null);
      setRepayAmount('');
      load();
    } catch (err: any) {
      setMsg({ text: err.message, type: 'error' });
    }
  }

  const userScore = score?.totalScore || 0;
  const eligibleTier = LOAN_TIERS.filter(t => userScore >= t.minScore).pop();
  // Only block new requests for actively running loans; PENDING/REJECTED should not block
  const activeLoan = loans.find(l => ['APPROVED', 'DISBURSED', 'REPAYING'].includes(l.status));

  const messageBox = msg && (
    <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`} role={msg.type === 'error' ? 'alert' : 'status'}>
      <span style={{ flex: 1 }}>{msg.text}</span>
      <button
        type="button"
        onClick={() => setMsg(null)}
        aria-label="Dismiss message"
        style={{ background: 'none', border: 'none', color: 'inherit', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 28, minHeight: 28 }}
      >
        <X size={16} />
      </button>
    </div>
  );

  if (!isConnected && !loading) {
    return (
      <div style={{ minHeight: '100vh' }}>
        <Navbar />
        <main id="main" className="container page-content">
          <header className="page-header">
            <div>
              <span className="eyebrow">Loans</span>
              <h1>Borrow</h1>
              <p>Request a micro-loan backed by your TrustChain score.</p>
            </div>
          </header>
          <div className="glass-card" style={{ padding: 32, maxWidth: 520 }}>
            <h2 style={sectionTitle}>Wallet not connected</h2>
            <p style={{ color: 'var(--c-text-2)', margin: '12px 0 24px' }}>
              Connect a Stellar wallet to see your loan limit and request a loan.
            </p>
            <button type="button" onClick={connectWallet} className="btn btn-primary">Connect wallet</button>
          </div>
        </main>
      </div>
    );
  }

  const statItems = [
    { label: 'Loans issued', value: stats ? String(stats.totalLoans) : '—' },
    { label: 'Disbursed', value: stats ? `${parseFloat(stats.totalDisbursed).toFixed(0)} XLM` : '—' },
    { label: 'Loans repaid', value: stats ? String(stats.totalRepaid) : '—' },
    { label: 'Repayment rate', value: stats ? `${stats.repaymentRate}%` : '—' },
  ];

  const sources = [
    { key: 'defi', label: 'Smart contract', sub: 'Auto-approved' },
    { key: 'individual', label: 'Individual lender', sub: `${lenders.length} available` },
    { key: 'pool', label: 'Trust pool', sub: `${pools.length} available` },
  ];

  const txSteps = [
    'Preparing the loan request',
    'Waiting for your wallet signature',
    'Confirming on Stellar',
  ];

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">Loans</span>
            <h1>Borrow</h1>
            <p>Borrow against your trust score. Your tier sets how much you can take and for how long.</p>
          </div>
          <div>
            <button type="button" className="btn btn-primary" onClick={() => setTab('request')}>Request a loan</button>
          </div>
        </header>

        {/* Network stats */}
        <section aria-label="Platform totals" style={{ marginBottom: 40 }}>
          <div className="grid-4">
            {statItems.map(s => (
              <div key={s.label} className="glass-card" style={{ padding: '16px 20px' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--c-text-3)' }}>{s.label}</div>
                <div className="num" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--c-text)', marginTop: 4 }}>{s.value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Loan tiers */}
        <section style={{ marginBottom: 40 }}>
          <div style={sectionHead}>
            <span className="eyebrow">Limits</span>
            <h2 style={sectionTitle}>Loan tiers</h2>
          </div>
          <div className="glass-card" style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tier</th>
                  <th>Min score</th>
                  <th>Max loan</th>
                  <th>Term</th>
                  <th>Fee</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {LOAN_TIERS.map(t => {
                  const minAllowed = t.tier === 'Bronze' ? 150 : t.minScore;
                  const eligible = userScore >= minAllowed;
                  return (
                    <tr key={t.tier}>
                      <td style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, color: tierColor(t.id) }}>{t.tier}</td>
                      <td className="num">{minAllowed}</td>
                      <td className="num">{t.maxAmount} XLM</td>
                      <td className="num">{t.duration}</td>
                      <td className="num">{t.fee}</td>
                      <td><span className={`badge ${eligible ? 'badge-success' : 'badge-muted'}`}>{eligible ? 'Unlocked' : 'Locked'}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Tabs */}
        <div role="group" aria-label="Loan views" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {(['request', 'history'] as const).map(t => (
            <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`btn ${tab === t ? 'btn-secondary' : 'btn-ghost'}`}>
              {t === 'request' ? 'New request' : `My loans (${loans.length})`}
            </button>
          ))}
        </div>

        {/* Eligibility dialog */}
        {eligibilityModal && (
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
            onClick={() => setEligibilityModal(false)}
          >
            <div
              className="glass-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="eligibility-title"
              style={{ padding: 32, maxWidth: 440, width: '100%' }}
              onClick={e => e.stopPropagation()}
            >
              <h2 id="eligibility-title" style={sectionTitle}>Score too low</h2>
              <p style={{ color: 'var(--c-text-2)', margin: '12px 0 8px' }}>
                Your score is <span className="num" style={{ color: 'var(--c-danger)' }}>{userScore}</span>. You need at least <span className="num" style={{ color: 'var(--c-text)' }}>150</span> to request a loan.
              </p>
              <p style={{ color: 'var(--c-text-2)', marginBottom: 24 }}>
                Join a trust circle and collect peer vouches to raise your score.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => router.push('/circles')} className="btn btn-primary">Open trust circles</button>
                <button type="button" onClick={() => setEligibilityModal(false)} className="btn btn-ghost">Close</button>
              </div>
            </div>
          </div>
        )}

        {tab === 'request' ? (
          <section style={{ maxWidth: 640 }}>
            <div style={sectionHead}>
              <span className="eyebrow">New request</span>
              <h2 style={sectionTitle}>Request a loan</h2>
            </div>

            <div className="glass-card" style={{ padding: 28 }}>
              {activeLoan ? (
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>You already have an open loan</h3>
                  <p style={{ color: 'var(--c-text-2)', marginBottom: 20 }}>
                    Repay your current loan before requesting another one.
                  </p>
                  <button type="button" onClick={() => setTab('history')} className="btn btn-secondary">View my loans</button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  {eligibleTier ? (
                    <p style={{ color: 'var(--c-text-2)' }}>
                      Your tier is <strong style={{ color: tierColor(eligibleTier.id), fontFamily: 'var(--font-heading)' }}>{eligibleTier.tier}</strong>. You can borrow up to <span className="num" style={{ color: 'var(--c-text)' }}>{eligibleTier.maxAmount} XLM</span>.
                    </p>
                  ) : (
                    <p style={{ color: 'var(--c-text-2)' }}>
                      Your score does not unlock a loan yet. <span className="num">450</span> is the minimum for a funding source.
                    </p>
                  )}

                  {/* Funding source */}
                  <div role="group" aria-labelledby="source-label">
                    <div id="source-label" style={fieldLabel}>Funding source</div>
                    <div className="grid-3" style={{ gap: 8 }}>
                      {sources.map(src => {
                        const active = fundingSource === src.key && !!eligibleTier;
                        return (
                          <button
                            key={src.key}
                            type="button"
                            aria-pressed={active}
                            className={`btn ${active ? 'btn-secondary' : 'btn-ghost'}`}
                            onClick={() => {
                              if (!eligibleTier) { setEligibilityModal(true); return; }
                              setFundingSource(src.key as any); setSelectedLender(null); setSelectedPool(null);
                            }}
                            style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, whiteSpace: 'normal', textAlign: 'left' }}
                          >
                            <span>{src.label}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 400, letterSpacing: 0, textTransform: 'none', color: 'var(--c-text-3)' }}>
                              {!eligibleTier ? 'Score 450+ required' : src.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Individual lender picker */}
                  {fundingSource === 'individual' && (
                    <div>
                      <div style={fieldLabel}>Available lenders</div>
                      {lenders.length === 0 ? (
                        <div className="alert alert-warning">No registered lenders yet. Check back later.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {lenders.map(l => {
                            const selected = selectedLender?.pubKey === l.pubKey;
                            return (
                              <button
                                key={l.pubKey}
                                type="button"
                                aria-pressed={selected}
                                className={`btn ${selected ? 'btn-secondary' : 'btn-ghost'}`}
                                onClick={() => setSelectedLender(selected ? null : l)}
                                style={{ justifyContent: 'space-between', gap: 16, textAlign: 'left', whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0, flexWrap: 'wrap' }}
                              >
                                <span>
                                  <span style={{ display: 'block', fontWeight: 600 }}>{l.displayName}</span>
                                  <span style={{ ...specLine, display: 'block' }}>
                                    Score: {l.score} · Min required: {l.minBorrowerScore} · Cap: {l.maxExposure} XLM
                                  </span>
                                </span>
                                <span className={`badge ${l.manualReview ? 'badge-warning' : 'badge-success'}`}>
                                  {l.manualReview ? 'Manual review' : 'Auto approve'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Trust pool picker */}
                  {fundingSource === 'pool' && (
                    <div>
                      <div style={fieldLabel}>Available trust pools</div>
                      {pools.length === 0 ? (
                        <div className="alert alert-warning">No active pools yet. Circle owners at Platinum tier can open one.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {pools.map(p => {
                            const selected = selectedPool?.id === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                aria-pressed={selected}
                                className={`btn ${selected ? 'btn-secondary' : 'btn-ghost'}`}
                                onClick={() => setSelectedPool(selected ? null : p)}
                                style={{ justifyContent: 'space-between', gap: 16, textAlign: 'left', whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0, flexWrap: 'wrap' }}
                              >
                                <span>
                                  <span style={{ display: 'block', fontWeight: 600 }}>{p.name}</span>
                                  <span style={{ ...specLine, display: 'block' }}>
                                    {p.openToOutside ? 'Open to all' : 'Members only'} · Min score: {p.minBorrowerScore} · Max loan: ${p.maxLoanPerBorrower}
                                  </span>
                                </span>
                                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                  <span className="badge badge-muted">Owner: {p.ownerTier?.toUpperCase()}</span>
                                  <span className={`badge ${p.manualApproval ? 'badge-warning' : 'badge-success'}`}>
                                    {p.manualApproval ? 'Platinum review' : 'Auto approve'}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {eligibleTier && (
                    <>
                      <div>
                        <label htmlFor="loan-amount" style={fieldLabel}>Amount (XLM)</label>
                        <input
                          id="loan-amount"
                          type="number" className="input num"
                          placeholder={`1 – ${eligibleTier.maxAmount}`}
                          value={form.amount}
                          onChange={e => setForm({ ...form, amount: e.target.value })}
                          min="1" max={eligibleTier.maxAmount}
                        />
                      </div>
                      <div>
                        <label htmlFor="loan-purpose" style={fieldLabel}>What is the loan for?</label>
                        <select id="loan-purpose" className="input" value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })}>
                          {PURPOSES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="loan-term" style={{ ...fieldLabel, display: 'flex', justifyContent: 'space-between' }}>
                          <span>Repayment term</span>
                          <span className="num" style={{ color: 'var(--c-primary)' }}>{form.durationDays} days</span>
                        </label>
                        <input
                          id="loan-term"
                          type="range" min="7" max={eligibleTier.duration.split(' ')[0]}
                          value={form.durationDays}
                          onChange={e => setForm({ ...form, durationDays: parseInt(e.target.value) })}
                          style={{ width: '100%', accentColor: 'var(--c-primary)', minHeight: 44 }}
                        />
                      </div>

                      {/* Fee sponsorship */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderTop: '1px solid var(--c-border)', paddingTop: 20 }}>
                        <div id="gasless-label">
                          <div style={{ fontWeight: 500, color: 'var(--c-text)' }}>Let TrustChain pay the network fee</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--c-text-3)', marginTop: 2 }}>
                            Your transaction is wrapped in a Stellar fee-bump transaction and the protocol treasury covers the fee.
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={gaslessMode}
                          aria-labelledby="gasless-label"
                          onClick={() => setGaslessMode(!gaslessMode)}
                          style={{
                            flexShrink: 0, minWidth: 64, minHeight: 44, padding: '0 12px',
                            border: `1px solid ${gaslessMode ? 'var(--c-primary)' : 'var(--c-border-hover)'}`,
                            background: gaslessMode ? 'var(--c-primary)' : 'transparent',
                            color: gaslessMode ? 'var(--c-btn-text)' : 'var(--c-text-2)',
                            fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em',
                          }}
                        >
                          {gaslessMode ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      {form.amount && (
                        <dl style={{ border: '1px solid var(--c-border)', background: 'var(--c-bg-alt)', padding: '4px 16px' }}>
                          {[
                            { k: 'Principal', v: `${form.amount} XLM` },
                            { k: `Fee (${eligibleTier.fee})`, v: `${(parseFloat(form.amount || '0') * parseFloat(eligibleTier.fee) / 100).toFixed(2)} TRUST` },
                            { k: 'Repay by', v: new Date(Date.now() + form.durationDays * 86400000).toLocaleDateString() },
                          ].map((row, i) => (
                            <div key={row.k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderTop: i ? '1px solid var(--c-border)' : 'none' }}>
                              <dt style={{ color: 'var(--c-text-3)', fontSize: '0.85rem' }}>{row.k}</dt>
                              <dd className="num" style={{ color: 'var(--c-text)', fontSize: '0.9rem' }}>{row.v}</dd>
                            </div>
                          ))}
                        </dl>
                      )}

                      {/* Default penalties */}
                      <div className="alert alert-error" style={{ flexDirection: 'column' }}>
                        <strong style={{ fontFamily: 'var(--font-heading)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>What happens if you default</strong>
                        <ul style={{ listStyle: 'none', width: '100%' }}>
                          {PENALTIES.map((p, i) => (
                            <li key={p.title} style={{ padding: '8px 0', borderTop: i ? '1px solid var(--c-border)' : 'none', color: 'var(--c-text-2)' }}>
                              <span style={{ color: '#FF7A86', fontWeight: 600 }}>{p.title}. </span>{p.desc}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Transaction progress */}
                      {submitting && (
                        <ol aria-live="polite" style={{ listStyle: 'none', border: '1px solid var(--c-border)', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {txSteps.map((label, i) => {
                            const n = i + 1;
                            const done = txStep > n;
                            const current = txStep === n;
                            return (
                              <li key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: '0.85rem', color: done || current ? 'var(--c-text)' : 'var(--c-text-3)' }}>
                                <span>{label}</span>
                                <span className={`badge ${done ? 'badge-success' : current ? 'badge-live' : 'badge-muted'}`}>
                                  {done ? 'Done' : current ? 'In progress' : 'Waiting'}
                                </span>
                              </li>
                            );
                          })}
                        </ol>
                      )}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <button type="button" onClick={requestLoan} disabled={submitting || !form.amount} className="btn btn-primary">
                          {submitting ? 'Submitting…' : 'Submit loan request'}
                        </button>
                        <p style={{ fontSize: '0.78rem', color: 'var(--c-text-3)' }}>
                          Loans run on Stellar testnet. You will be asked to sign in your wallet.
                        </p>
                        {messageBox}
                      </div>
                    </>
                  )}
                  {!eligibleTier && messageBox}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section>
            <div style={sectionHead}>
              <span className="eyebrow">History</span>
              <h2 style={sectionTitle}>My loans</h2>
            </div>
            {messageBox && <div style={{ marginBottom: 16 }}>{messageBox}</div>}

            {loading && loans.length === 0 ? (
              <p className="loader-line">Loading your loans</p>
            ) : loans.length === 0 ? (
              <div className="glass-card" style={{ padding: 28 }}>
                <p style={{ color: 'var(--c-text-2)', marginBottom: 16 }}>You have no loans yet.</p>
                <button type="button" onClick={() => setTab('request')} className="btn btn-primary">Request a loan</button>
              </div>
            ) : (
              <div className="glass-card" style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Amount</th>
                      <th>Purpose</th>
                      <th>Due</th>
                      <th>Repaid</th>
                      <th>Status</th>
                      <th><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loans.map(loan => {
                      const totalOwed = loan.amount + (loan.amount * (loan.feePercent || 0) / 100);
                      const progress = Math.min(100, Math.round((loan.repaidAmount / totalOwed) * 100));
                      const remaining = Math.max(0, totalOwed - loan.repaidAmount);
                      const open = ['APPROVED', 'DISBURSED', 'REPAYING'].includes(loan.status);
                      return (
                        <Fragment key={loan._id}>
                          <tr>
                            <td className="num" style={{ color: 'var(--c-text)', whiteSpace: 'nowrap' }}>{loan.amount} {loan.currency}</td>
                            <td style={{ textTransform: 'capitalize' }}>{loan.purpose.replace(/_/g, ' ')}</td>
                            <td className="num" style={{ whiteSpace: 'nowrap' }}>{new Date(loan.dueDate).toLocaleDateString()}</td>
                            <td style={{ minWidth: 160 }}>
                              <div className="num" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                                {loan.repaidAmount} / {totalOwed.toFixed(2)} ({progress}%)
                              </div>
                              <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${progress}%`, background: loan.status === 'REPAID' ? 'var(--c-success)' : 'var(--c-primary)' }} />
                              </div>
                            </td>
                            <td><span className={`badge ${statusBadge(loan.status)}`}>{loan.status}</span></td>
                            <td style={{ textAlign: 'right' }}>
                              {open && repayingId !== loan._id && (
                                <button type="button" onClick={() => setRepayingId(loan._id)} className="btn btn-secondary">Repay</button>
                              )}
                            </td>
                          </tr>
                          {open && repayingId === loan._id && (
                            <tr>
                              <td colSpan={6} style={{ background: 'var(--c-bg-alt)' }}>
                                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                                  <input
                                    type="number" className="input num"
                                    aria-label={`Repayment amount, up to ${remaining.toFixed(2)}`}
                                    placeholder={`Up to ${remaining.toFixed(2)}`}
                                    value={repayAmount} onChange={e => setRepayAmount(e.target.value)}
                                    style={{ flex: '1 1 200px', maxWidth: 280 }}
                                    max={remaining}
                                  />
                                  <button type="button" onClick={() => repayLoan(loan._id)} className="btn btn-primary">Confirm repayment</button>
                                  <button type="button" onClick={() => { setRepayingId(null); setRepayAmount(''); }} className="btn btn-ghost">Cancel</button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
