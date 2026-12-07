'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import useWalletStore from '@/store/walletStore';
import { TIERS } from '@/lib/tiers';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

/* Score components — maxima match lib/creditEngine.ts */
const PARTS = [
  {
    key: 'T', name: 'Trust', max: 400, color: 'var(--c-primary)',
    body: 'Vouches from people in your circles. A vouch from someone with a high score counts for more than one from a new wallet.',
  },
  {
    key: 'B', name: 'Behaviour', max: 400, color: 'var(--c-secondary)',
    body: 'Your repayment record. Loans repaid on time raise it. Overdue loans cost 20 points and defaults cost 80.',
  },
  {
    key: 'A', name: 'Activity', max: 200, color: 'var(--c-accent)',
    body: 'Wallet age, the circles you belong to, and how often you vouch for others.',
  },
];

const BORROW_STEPS = [
  ['Connect a Stellar wallet', 'Freighter, Albedo, LOBSTR or xBull. You sign a challenge to log in, so there is no password to store.'],
  ['Join a trust circle', 'A small group of people who know you. Members approve each other in.'],
  ['Get vouched for', 'Circle members attest that they trust you, and your score is recalculated.'],
  ['Borrow from a pool', 'Lenders set a minimum score. Clear it and you can request XLM, then repay on time to raise your score.'],
];

const LEND_STEPS = [
  ['Deposit XLM into a pool', 'Your deposit sits in a community lending pool.'],
  ['Set your limits', 'Choose the minimum borrower score, your maximum exposure, and whether you review each request yourself.'],
  ['Earn interest', 'Repayments pay interest back to the pool. Your accrued share shows in your portfolio.'],
];

type Metrics = { users?: { total: number }; loans?: { total: number; repaymentRate: number; totalDisbursed: number }; network?: { circles: number; attestations: number } };

export default function LandingPage() {
  const { isConnected } = useWalletStore();
  const router = useRouter();
  const [m, setM] = useState<Metrics | null>(null);
  const [mFailed, setMFailed] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('tc_token');
    if (token && isConnected) router.push('/dashboard');
  }, [isConnected, router]);

  useEffect(() => {
    fetch('/api/metrics')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(setM)
      .catch(() => setMFailed(true));
  }, []);

  const fmt = (v: number | undefined, suffix = '') =>
    v === undefined || v === null ? '—' : `${v.toLocaleString('en-US')}${suffix}`;

  const LIVE = [
    { label: 'Wallets scored', value: fmt(m?.users?.total) },
    { label: 'Trust circles', value: fmt(m?.network?.circles) },
    { label: 'Vouches recorded', value: fmt(m?.network?.attestations) },
    { label: 'Loans issued', value: fmt(m?.loans?.total) },
    { label: 'Repaid on time', value: fmt(m?.loans?.repaymentRate, '%') },
    { label: 'XLM lent', value: fmt(m?.loans?.totalDisbursed) },
  ];

  return (
    <>
      <Navbar />
      <main id="main">

        {/* ── HERO ── */}
        <section className="lp-hero">
          <div className="container lp-hero-grid">
            <div className="lp-hero-copy">
              <span className="eyebrow lp-in" style={{ animationDelay: '0ms' }}>Stellar testnet · open beta</span>
              <h1 className="lp-h1 glitch-in">
                Credit scores for people <span className="gradient-text">banks can&apos;t score.</span>
              </h1>
              <p className="lp-lede lp-in" style={{ animationDelay: '250ms' }}>
                The people who know you vouch for you in a trust circle. TrustChain turns those vouches
                and your repayment record into a credit score from 0 to 1000 on Stellar. Clear a lender&apos;s
                minimum and you can borrow XLM from a community pool.
              </p>
              <div className="lp-actions lp-in" style={{ animationDelay: '350ms' }}>
                <Link href="/dashboard" className="btn btn-primary">Check your score <ArrowRight size={16} aria-hidden="true" /></Link>
                <a href="#score" className="btn btn-ghost">See how scoring works</a>
              </div>
            </div>

            {/* product readout */}
            <div className="lp-hud lp-in" style={{ animationDelay: '200ms' }} aria-label="Example TrustChain score readout">
              <div className="lp-hud-bar">
                <span className="num">GBX4…Q7LM</span>
                <span className="badge badge-live"><span className="glow-dot" /> Synced</span>
              </div>
              <div className="lp-hud-score">
                <div>
                  <div className="eyebrow">Credit score</div>
                  <div className="lp-hud-num num">742</div>
                </div>
                <div className="lp-hud-tier">
                  <span className="num" style={{ color: 'var(--c-text-3)' }}>/ 1000</span>
                  <span className="badge badge-muted" style={{ color: '#B3BAC5' }}>Silver</span>
                </div>
              </div>
              <div className="lp-hud-parts">
                {[['T', 'Trust', 268, 400, 'var(--c-primary)'], ['B', 'Behaviour', 330, 400, 'var(--c-secondary)'], ['A', 'Activity', 144, 200, 'var(--c-accent)']].map(([k, n, v, max, c]) => (
                  <div key={k as string} className="lp-hud-part">
                    <div className="lp-hud-part-row">
                      <span><b className="num" style={{ color: c as string }}>{k}</b> {n}</span>
                      <span className="num">{v} / {max}</span>
                    </div>
                    <div className="lp-seg"><span style={{ width: `${((v as number) / (max as number)) * 100}%`, background: c as string }} /></div>
                  </div>
                ))}
              </div>
              <ol className="lp-log">
                <li><span className="num lp-log-t">14:02</span> Vouch from GDQ2…8KPA <span className="num lp-up">+38</span></li>
                <li><span className="num lp-log-t">09:41</span> Loan repaid · 120 XLM <span className="num lp-up">+24</span></li>
                <li><span className="num lp-log-t">Mon</span> Joined circle “Ward 9 Traders” <span className="num lp-up">+20</span></li>
              </ol>
            </div>
          </div>
        </section>

        {/* ── SCORE FORMULA ── */}
        <section id="score" className="lp-section">
          <div className="container">
            <span className="eyebrow">How the score is built</span>
            <h2 className="lp-h2">Three numbers, one score</h2>
            <div className="lp-formula num" aria-label="Score equals Trust plus Behaviour plus Activity, from 0 to 1000">
              <span>SCORE</span><i>=</i><span style={{ color: 'var(--c-primary)' }}>T</span><i>+</i>
              <span style={{ color: 'var(--c-secondary)' }}>B</span><i>+</i>
              <span style={{ color: 'var(--c-accent)' }}>A</span>
              <em>0 – 1000</em>
            </div>
            <div className="lp-parts">
              {PARTS.map(p => (
                <div key={p.key} className="lp-part">
                  <div className="lp-part-head">
                    <span className="lp-part-key num" style={{ color: p.color }}>{p.key}</span>
                    <span className="num lp-part-range">0 – {p.max}</span>
                  </div>
                  <h3>{p.name}</h3>
                  <p>{p.body}</p>
                </div>
              ))}
            </div>

            {/* tier ruler */}
            <div className="lp-ruler" role="img" aria-label="Score tiers from Establishing at 0 to Platinum at 900 and above">
              {TIERS.map(t => (
                <div key={t.id} className="lp-ruler-seg" style={{ flexGrow: t.max - t.min + 1 }}>
                  <span className="lp-ruler-fill" style={{ background: t.color }} />
                  <span className="lp-ruler-name" style={{ color: t.color }}>{t.label}</span>
                  <span className="num lp-ruler-min">{t.min}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── BORROW / LEND ── */}
        <section className="lp-section lp-band">
          <div className="container">
            <span className="eyebrow">Two sides of a pool</span>
            <h2 className="lp-h2">Borrow on your reputation, or lend to it</h2>
            <div className="lp-paths">
              <div>
                <h3 className="lp-path-title">If you need a loan</h3>
                <ol className="lp-steps">
                  {BORROW_STEPS.map(([t, d], i) => (
                    <li key={t}><span className="num lp-step-n">{String(i + 1).padStart(2, '0')}</span><div><b>{t}</b><p>{d}</p></div></li>
                  ))}
                </ol>
                <Link href="/circles" className="btn btn-primary" style={{ marginTop: 28 }}>Find a circle</Link>
              </div>
              <div>
                <h3 className="lp-path-title">If you have XLM to lend</h3>
                <ol className="lp-steps">
                  {LEND_STEPS.map(([t, d], i) => (
                    <li key={t}><span className="num lp-step-n">{String(i + 1).padStart(2, '0')}</span><div><b>{t}</b><p>{d}</p></div></li>
                  ))}
                </ol>
                <Link href="/lender" className="btn btn-secondary" style={{ marginTop: 28 }}>Open a lending pool</Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── LIVE NETWORK ── */}
        <section className="lp-section">
          <div className="container">
            <div className="lp-live-head">
              <div>
                <span className="eyebrow">Live from the network</span>
                <h2 className="lp-h2">What&apos;s on the testnet right now</h2>
              </div>
              <Link href="/metrics" className="link lp-more">All network stats <ArrowUpRight size={14} aria-hidden="true" /></Link>
            </div>
            <dl className="lp-live">
              {LIVE.map(s => (
                <div key={s.label}>
                  <dt className="eyebrow">{s.label}</dt>
                  <dd className="num">{s.value}</dd>
                </div>
              ))}
            </dl>
            {mFailed && <p className="lp-live-note">Couldn&apos;t reach the stats service. Numbers will show once it responds.</p>}
          </div>
        </section>

        {/* ── CLOSE ── */}
        <section className="lp-close">
          <div className="container">
            <p className="lp-close-line">Your network<br />is your <span className="gradient-text">collateral.</span></p>
            <div className="lp-actions">
              <Link href="/dashboard" className="btn btn-primary">Check your score <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link href="/about" className="btn btn-ghost">Read about TrustChain</Link>
            </div>
          </div>
        </section>
      </main>

      <style>{`
        .lp-in { animation: fadeInUp .5s var(--ease-out) both; }

        .lp-hero { min-height: 100svh; display: flex; align-items: center; padding: calc(var(--nav-h) + 48px) 0 72px; position: relative; overflow: hidden; }
        .lp-hero::before {
          content: ''; position: absolute; inset: 0; pointer-events: none;
          background: radial-gradient(60% 50% at 78% 45%, rgba(0,225,255,.07), transparent 70%);
        }
        .lp-hero-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 64px; align-items: center; }
        .lp-h1 { font-size: clamp(2.6rem, 5.6vw, 4.9rem); line-height: .98; letter-spacing: -0.02em; margin: 20px 0 24px; }
        .lp-lede { font-size: 1.08rem; color: var(--c-text-2); max-width: 54ch; line-height: 1.65; }
        .lp-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 36px; }

        .lp-hud { background: var(--c-surface); border: 1px solid var(--c-border); position: relative; }
        .lp-hud::before, .lp-hud::after { content: ''; position: absolute; width: 14px; height: 14px; }
        .lp-hud::before { top: -1px; left: -1px; border-top: 2px solid var(--c-primary); border-left: 2px solid var(--c-primary); }
        .lp-hud::after { bottom: -1px; right: -1px; border-bottom: 2px solid var(--c-secondary); border-right: 2px solid var(--c-secondary); }
        .lp-hud-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; border-bottom: 1px solid var(--c-border); font-size: .8rem; color: var(--c-text-3); }
        .lp-hud-score { display: flex; justify-content: space-between; align-items: flex-end; padding: 24px 20px 20px; }
        .lp-hud-num { font-size: clamp(4rem, 8vw, 6.2rem); line-height: .9; font-weight: 700; color: var(--c-primary); margin-top: 8px; letter-spacing: -0.04em; }
        .lp-hud-tier { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; padding-bottom: 6px; }
        .lp-hud-parts { padding: 0 20px 20px; display: grid; gap: 14px; }
        .lp-hud-part-row { display: flex; justify-content: space-between; font-size: .82rem; color: var(--c-text-2); margin-bottom: 6px; }
        .lp-hud-part-row .num { color: var(--c-text-3); font-size: .78rem; }
        .lp-seg { height: 8px; background: repeating-linear-gradient(90deg, var(--c-surface-2) 0 6px, transparent 6px 8px); }
        .lp-seg span { display: block; height: 100%; animation: grow 1s var(--ease-out) .5s both;
          -webkit-mask: repeating-linear-gradient(90deg, #000 0 6px, transparent 6px 8px); mask: repeating-linear-gradient(90deg, #000 0 6px, transparent 6px 8px); }
        @keyframes grow { from { width: 0; } }
        .lp-log { list-style: none; border-top: 1px solid var(--c-border); padding: 12px 20px 14px; font-size: .82rem; color: var(--c-text-2); }
        .lp-log li { display: flex; gap: 12px; align-items: baseline; padding: 5px 0; }
        .lp-log-t { color: var(--c-muted); font-size: .72rem; width: 38px; flex-shrink: 0; }
        .lp-up { margin-left: auto; color: var(--c-success); font-size: .78rem; }

        .lp-section { padding: 120px 0; border-top: 1px solid var(--c-border); }
        .lp-band { background: var(--c-bg-alt); }
        .lp-h2 { font-size: clamp(1.9rem, 3.8vw, 3rem); margin-top: 14px; max-width: 20ch; }

        .lp-formula { display: flex; flex-wrap: wrap; align-items: baseline; gap: 18px; margin: 48px 0 40px; font-size: clamp(2rem, 5vw, 3.6rem); font-weight: 700; }
        .lp-formula i { font-style: normal; color: var(--c-muted); font-weight: 400; }
        .lp-formula em { font-style: normal; font-size: .9rem; color: var(--c-text-3); letter-spacing: .1em; margin-left: 8px; }
        .lp-parts { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--c-border); }
        .lp-part { padding: 28px 28px 8px 0; }
        .lp-part + .lp-part { padding-left: 28px; border-left: 1px solid var(--c-border); }
        .lp-part-head { display: flex; justify-content: space-between; align-items: baseline; }
        .lp-part-key { font-size: 2.4rem; font-weight: 700; line-height: 1; }
        .lp-part-range { font-size: .78rem; color: var(--c-text-3); }
        .lp-part h3 { font-size: 1.15rem; margin: 14px 0 8px; text-transform: uppercase; letter-spacing: .04em; }
        .lp-part p { color: var(--c-text-2); font-size: .95rem; max-width: 36ch; }

        .lp-ruler { display: flex; gap: 3px; margin-top: 64px; }
        .lp-ruler-seg { position: relative; flex-basis: 0; min-width: 0; padding-top: 18px; }
        .lp-ruler-fill { position: absolute; top: 0; left: 0; right: 0; height: 6px; }
        .lp-ruler-name { display: block; font-family: var(--font-heading); font-weight: 600; font-size: .85rem; text-transform: uppercase; letter-spacing: .04em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .lp-ruler-min { display: block; font-size: .72rem; color: var(--c-text-3); margin-top: 2px; }

        .lp-paths { display: grid; grid-template-columns: 1fr 1fr; gap: 64px; margin-top: 56px; }
        .lp-path-title { font-size: 1.05rem; text-transform: uppercase; letter-spacing: .06em; color: var(--c-text); padding-bottom: 14px; border-bottom: 1px solid var(--c-border-hover); }
        .lp-steps { list-style: none; }
        .lp-steps li { display: flex; gap: 20px; padding: 18px 0; border-bottom: 1px solid var(--c-border); }
        .lp-step-n { color: var(--c-primary); font-size: .8rem; padding-top: 3px; }
        .lp-steps b { font-family: var(--font-heading); font-weight: 600; font-size: 1.02rem; color: var(--c-text); }
        .lp-steps p { color: var(--c-text-2); font-size: .92rem; margin-top: 4px; max-width: 46ch; }

        .lp-live-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; flex-wrap: wrap; }
        .lp-more { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-family: var(--font-mono); font-size: .8rem; letter-spacing: .06em; text-transform: uppercase; }
        .lp-live { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 48px; border-top: 1px solid var(--c-border); border-left: 1px solid var(--c-border); }
        .lp-live > div { padding: 28px 24px; border-right: 1px solid var(--c-border); border-bottom: 1px solid var(--c-border); }
        .lp-live dd { font-size: clamp(2rem, 4vw, 3rem); font-weight: 700; color: var(--c-text); margin-top: 12px; line-height: 1; }
        .lp-live > div:nth-child(5) dd { color: var(--c-primary); }
        .lp-live-note { margin-top: 16px; color: var(--c-text-3); font-size: .85rem; }

        .lp-close { padding: 140px 0 120px; border-top: 1px solid var(--c-border); position: relative; overflow: hidden; }
        .lp-close-line { font-family: var(--font-heading); font-weight: 700; text-transform: uppercase; font-size: clamp(3rem, 9vw, 8rem); line-height: .92; letter-spacing: -0.03em; }

        @media (max-width: 1024px) {
          .lp-hero-grid { grid-template-columns: 1fr; gap: 48px; }
          .lp-hud { max-width: 560px; }
          .lp-paths { grid-template-columns: 1fr; gap: 56px; }
        }
        @media (max-width: 768px) {
          .lp-section { padding: 80px 0; }
          .lp-parts { grid-template-columns: 1fr; }
          .lp-part, .lp-part + .lp-part { padding: 24px 0; border-left: 0; border-bottom: 1px solid var(--c-border); }
          .lp-live { grid-template-columns: repeat(2, 1fr); }
          .lp-ruler { flex-wrap: wrap; row-gap: 16px; }
          .lp-ruler-seg { flex: 1 1 30% !important; }
          .lp-actions .btn { flex: 1 1 100%; }
        }
        @media (max-width: 420px) {
          .lp-live > div { padding: 20px 14px; }
          .lp-hud-bar { padding: 12px 14px; }
          .lp-hud-score, .lp-hud-parts, .lp-log { padding-left: 14px; padding-right: 14px; }
        }
      `}</style>
    </>
  );
}
