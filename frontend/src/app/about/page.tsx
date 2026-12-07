'use client';
import Navbar from '@/components/Navbar';
import Link from 'next/link';

const scoreParts = [
  { name: 'Trust', range: '0–400', text: 'Comes from vouches by people in your circles. Vouches from higher-scored members count for more.' },
  { name: 'Behaviour', range: '0–400', text: 'Comes from how you handle loans: repaying on time raises it, defaulting lowers it.' },
  { name: 'Activity', range: '0–200', text: 'Comes from how active your account is on TrustChain.' },
];

const penalties = [
  { title: 'Borrower loses TRUST tokens', text: "On default, the borrower's entire TRUST token balance is burned." },
  { title: 'Vouchers are penalised', text: 'Each person who vouched for the borrower loses 100 TRUST tokens and 40 Behaviour points.' },
  { title: 'Borrower score drops', text: "The borrower's Behaviour score falls by 150 points. This usually moves them down a tier and blocks new loans." },
];

const circleParts = [
  { title: 'UCI (Unique Circle Identifier)', text: 'Every circle gets a unique UCI when it is created. Anyone with the UCI can find the circle, even if it is private.' },
  { title: 'Public and private circles', text: 'Public circles are listed in the directory. Private circles are only found through the UCI or a join link from the owner. Owners can switch at any time.' },
  { title: 'Invite codes', text: 'Joining a private circle normally waits for the owner to approve. An invite code from the owner lets someone join immediately.' },
  { title: 'Money pools', text: "An owner can turn a circle into a money pool. Members deposit XLM, the pool funds loans, and depositors earn a share of the interest in proportion to what they put in." },
];

const moneyParts = [
  { title: 'Interest depends on tier', text: 'Higher tiers pay less. Platinum borrowers pay about 0.5%, and lower tiers pay up to about 2%.' },
  { title: 'Pool interest is shared', text: 'When a pool pays out or closes, collected interest is split between depositors according to their share of the pool.' },
  { title: 'Protocol fee', text: 'A small fee, around 0.2%, is taken from repayments to cover running costs.' },
];

const planned = [
  { title: 'Outside lenders', text: 'Let lenders outside a circle fund micro-loans directly.' },
  { title: 'Identity checks', text: 'Add off-chain identity verification through oracles.' },
  { title: 'Scoring API', text: 'Let other apps read TrustChain scores.' },
];

const h2: React.CSSProperties = { fontSize: '1.2rem', marginBottom: 8 };

export default function AboutPage() {
  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">About</span>
            <h1>What TrustChain does</h1>
            <p>TrustChain turns the trust people have in each other into a credit score, then uses that score to give micro-loans from community lending pools. It runs on the Stellar testnet.</p>
          </div>
          <div>
            <Link href="/dashboard" className="btn btn-primary">Open dashboard</Link>
          </div>
        </header>

        <section style={{ marginBottom: 48 }}>
          <span className="eyebrow">Why</span>
          <h2 style={{ ...h2, marginTop: 8 }}>Credit without a bank history</h2>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '65ch' }}>
            Many people have a reputation in their community but no credit history or collateral, so banks cannot lend to them. TrustChain records that reputation on Stellar: people form circles, vouch for each other, and earn a score that lenders can read.
          </p>
        </section>

        <section style={{ marginBottom: 48 }}>
          <span className="eyebrow">Score</span>
          <h2 style={{ ...h2, marginTop: 8 }}>Your score runs from 0 to 1000</h2>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '65ch', marginBottom: 20 }}>It adds up three parts. The total decides your tier and which loans you can take.</p>
          <div className="grid-3">
            {scoreParts.map(p => (
              <div key={p.name} className="glass-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                  <h3 style={{ fontSize: '1rem', textTransform: 'uppercase' }}>{p.name}</h3>
                  <span className="num" style={{ color: 'var(--c-primary)', fontWeight: 700 }}>{p.range}</span>
                </div>
                <p style={{ color: 'var(--c-text-2)', fontSize: '0.9rem' }}>{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 48 }}>
          <span className="eyebrow">Circles</span>
          <h2 style={{ ...h2, marginTop: 8 }}>How circles work</h2>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '65ch', marginBottom: 20 }}>A circle is a group of people who vouch for each other. It is the unit that scores and pools are built on.</p>
          <div className="grid-2">
            {circleParts.map(p => (
              <div key={p.title} className="glass-card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>{p.title}</h3>
                <p style={{ color: 'var(--c-text-2)', fontSize: '0.9rem' }}>{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 48 }}>
          <span className="eyebrow">Loans</span>
          <h2 style={{ ...h2, marginTop: 8 }}>Interest and fees</h2>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '65ch', marginBottom: 20 }}>Loans come from money pools. Lenders earn interest, and the rate a borrower pays depends on their tier.</p>
          <div className="grid-3">
            {moneyParts.map(p => (
              <div key={p.title} className="glass-card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>{p.title}</h3>
                <p style={{ color: 'var(--c-text-2)', fontSize: '0.9rem' }}>{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 48 }}>
          <span className="eyebrow" style={{ color: 'var(--c-danger)' }}>Defaults</span>
          <h2 style={{ ...h2, marginTop: 8 }}>What happens when a borrower defaults</h2>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '65ch', marginBottom: 20 }}>There is no collateral. Instead, a default costs the borrower and the people who vouched for them.</p>
          <div className="grid-3">
            {penalties.map(p => (
              <div key={p.title} style={{ padding: 20, border: '1px solid var(--c-border)', borderLeft: '2px solid var(--c-danger)', background: 'var(--c-surface)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>{p.title}</h3>
                <p style={{ color: 'var(--c-text-2)', fontSize: '0.9rem' }}>{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 48 }}>
          <span className="eyebrow">Founder</span>
          <h2 style={{ ...h2, marginTop: 8 }}>Pratick Dutta</h2>
          <p style={{ color: 'var(--c-text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>Student developer and founder</p>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '65ch', marginBottom: 20 }}>
            I am a student developer. I built TrustChain to explore whether strong community bonds can stand in for collateral when people borrow.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a href="mailto:pratickdutta006@gmail.com" className="btn btn-ghost">Email</a>
            <a href="https://github.com/pratickdutta" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">GitHub</a>
          </div>
        </section>

        <section>
          <span className="eyebrow">Planned</span>
          <h2 style={{ ...h2, marginTop: 8 }}>Not built yet</h2>
          <div className="grid-3" style={{ marginTop: 16 }}>
            {planned.map(p => (
              <div key={p.title} className="glass-card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: '1rem', marginBottom: 8 }}>{p.title}</h3>
                <p style={{ color: 'var(--c-text-2)', fontSize: '0.9rem' }}>{p.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
