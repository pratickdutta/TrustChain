'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TIERS, tierColor, tierLabel } from '@/lib/tiers';

async function fetchMetrics() {
  const res = await fetch('/api/metrics', { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch metrics');
  return res.json();
}

async function fetchHealth() {
  const res = await fetch('/api/health', { cache: 'no-store' });
  return res.json();
}

const AXIS_TICK = { fill: '#8A929E', fontSize: 11, fontFamily: 'var(--font-mono)' };

function Kpis({ items }: { items: { label: string; value: string; sub?: string; color?: string }[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 1, background: 'var(--c-border)', border: '1px solid var(--c-border)' }}>
      {items.map(k => (
        <div key={k.label} style={{ background: 'var(--c-surface)', padding: '18px 18px 20px' }}>
          <span className="eyebrow">{k.label}</span>
          <div className="num" style={{ fontSize: '1.8rem', fontWeight: 700, color: k.color || 'var(--c-text)', marginTop: 10, lineHeight: 1.1 }}>{k.value}</div>
          {k.sub && <div style={{ fontSize: '0.75rem', color: 'var(--c-text-3)', marginTop: 6 }}>{k.sub}</div>}
        </div>
      ))}
    </div>
  );
}

function TierTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={{ background: 'var(--c-surface)', border: '1px solid var(--c-border-hover)', padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
      <div style={{ color: p.color }}>{p.label}</div>
      <div style={{ color: 'var(--c-text)' }}>{p.count} wallets</div>
    </div>
  );
}

export default function MetricsDashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [m, h] = await Promise.all([fetchMetrics(), fetchHealth()]);
      setMetrics(m);
      setHealth(h);
      setFailed(false);
      setLastRefresh(new Date());
    } catch (err) {
      console.error(err);
      setFailed(true);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000); // Auto-refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const m = metrics;
  const v = (x: any, suffix = '') => (x === undefined || x === null ? '—' : `${x}${suffix}`);

  const tierData = m?.network?.tierDistribution
    ? TIERS.map(t => ({
        id: t.id,
        label: t.label,
        color: t.color,
        count: m.network.tierDistribution.find((d: any) => d._id === t.id)?.count ?? 0,
      }))
    : [];

  const operational = health?.status === 'operational';

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">Network</span>
            <h1>Metrics</h1>
            <p>Users, loans and system health for TrustChain. Refreshes every 30 seconds.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span className={`badge ${health ? (operational ? 'badge-live' : 'badge-danger') : 'badge-muted'}`}>
              {health ? (operational ? 'Operational' : 'Degraded') : '—'}
            </span>
            <button onClick={load} className="btn btn-primary" disabled={loading}>Refresh</button>
          </div>
        </header>

        <div className="num" style={{ fontSize: '0.75rem', color: 'var(--c-text-3)', marginBottom: 24 }}>
          Last updated: {lastRefresh ? lastRefresh.toLocaleTimeString() : '—'}
        </div>

        {loading && !m && <p className="loader-line" style={{ marginBottom: 24 }}>Loading metrics</p>}
        {failed && !m && <div className="alert alert-error" role="alert" style={{ marginBottom: 24 }}>Could not load metrics. Try Refresh.</div>}

        <section style={{ marginBottom: 40 }} aria-labelledby="users-h">
          <div style={{ marginBottom: 14 }}>
            <span className="eyebrow">Users</span>
            <h2 id="users-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Activity</h2>
          </div>
          <Kpis items={[
            { label: 'Total users', value: v(m?.users?.total), sub: 'Registered, all time' },
            { label: 'Daily active', value: v(m?.users?.dau), sub: 'Last 24 hours' },
            { label: 'Weekly active', value: v(m?.users?.wau), sub: 'Last 7 days' },
            { label: 'Monthly active', value: v(m?.users?.mau), sub: 'Last 30 days' },
            { label: 'New today', value: v(m?.users?.newToday), sub: 'Last 24 hours' },
            { label: 'Retention', value: v(m?.users?.retentionRate, '%'), sub: 'Monthly active / total', color: 'var(--c-primary)' },
          ]} />
        </section>

        <section style={{ marginBottom: 40 }} aria-labelledby="loans-h">
          <div style={{ marginBottom: 14 }}>
            <span className="eyebrow">Loans</span>
            <h2 id="loans-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Lending</h2>
          </div>
          <Kpis items={[
            { label: 'Total loans', value: v(m?.loans?.total), sub: 'All time' },
            { label: 'Active', value: v(m?.loans?.active), sub: 'Currently running' },
            { label: 'Repaid', value: v(m?.loans?.repaid), sub: 'Settled in full', color: 'var(--c-success)' },
            { label: 'Defaulted', value: v(m?.loans?.defaulted), sub: 'Not repaid', color: m?.loans?.defaulted > 0 ? 'var(--c-danger)' : undefined },
            { label: 'Repayment rate', value: v(m?.loans?.repaymentRate, '%'), sub: 'Repaid / total', color: 'var(--c-primary)' },
            { label: 'Disbursed', value: m?.loans ? `${m.loans.totalDisbursed} XLM` : '—', sub: 'XLM-equivalent' },
          ]} />
        </section>

        <section style={{ marginBottom: 40 }} aria-labelledby="net-h">
          <div style={{ marginBottom: 14 }}>
            <span className="eyebrow">Network</span>
            <h2 id="net-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Circles and score tiers</h2>
          </div>
          <Kpis items={[
            { label: 'Trust circles', value: v(m?.network?.circles) },
            { label: 'Attestations', value: v(m?.network?.attestations) },
            { label: 'Total value locked', value: m?.loans ? `${m.loans.tvl} XLM` : '—' },
          ]} />

          <div className="glass-card" style={{ padding: 24, marginTop: 16 }}>
            <span className="eyebrow">Wallets per tier</span>
            {tierData.length === 0 ? (
              <p className="num" style={{ marginTop: 16, color: 'var(--c-text-3)' }}>—</p>
            ) : (
              <>
                <div style={{ width: '100%', height: 280, marginTop: 16 }} role="img"
                  aria-label={`Wallets per tier: ${tierData.map(t => `${t.label} ${t.count}`).join(', ')}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={tierData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid stroke="#232832" vertical={false} />
                      <XAxis dataKey="label" tick={AXIS_TICK} axisLine={{ stroke: '#232832' }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={36} />
                      <Tooltip content={<TierTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                      <Bar dataKey="count" isAnimationActive={false}>
                        {tierData.map(t => <Cell key={t.id} fill={tierColor(t.id)} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ overflowX: 'auto', marginTop: 16 }}>
                  <table className="data-table">
                    <thead><tr><th scope="col">Tier</th><th scope="col" style={{ textAlign: 'right' }}>Wallets</th><th scope="col" style={{ textAlign: 'right' }}>Share</th></tr></thead>
                    <tbody>
                      {(() => {
                        const total = tierData.reduce((s, t) => s + t.count, 0);
                        return tierData.map(t => (
                          <tr key={t.id}>
                            <td style={{ color: tierColor(t.id), fontWeight: 600 }}>{tierLabel(t.id)}</td>
                            <td className="num" style={{ textAlign: 'right' }}>{t.count}</td>
                            <td className="num" style={{ textAlign: 'right' }}>{total > 0 ? Math.round((t.count / total) * 100) : 0}%</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        <section style={{ marginBottom: 40 }} aria-labelledby="sys-h">
          <div style={{ marginBottom: 14 }}>
            <span className="eyebrow">System</span>
            <h2 id="sys-h" style={{ fontSize: '1.1rem', marginTop: 6 }}>Service health</h2>
          </div>
          <div className="glass-card" style={{ overflowX: 'auto' }}>
            {health ? (
              <table className="data-table">
                <thead><tr><th scope="col">Service</th><th scope="col">Status</th><th scope="col" style={{ textAlign: 'right' }}>Latency</th></tr></thead>
                <tbody>
                  {Object.entries(health.checks || {}).map(([name, check]: any) => (
                    <tr key={name}>
                      <td>{name === 'mongodb' ? 'MongoDB database' : name === 'stellarHorizon' ? 'Stellar Horizon API' : name}</td>
                      <td><span className={`badge ${check.status === 'healthy' ? 'badge-success' : 'badge-danger'}`}>{check.status}</span></td>
                      <td className="num" style={{ textAlign: 'right' }}>{check.latencyMs} ms</td>
                    </tr>
                  ))}
                  <tr>
                    <td>API server</td>
                    <td className="num">{health.environment}</td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      up {health.uptimeSeconds}s
                      {health.system?.memory && ` · ${health.system.memory.heapUsedMB}/${health.system.memory.heapTotalMB} MB`}
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className="num" style={{ padding: 24, color: 'var(--c-text-3)' }}>—</p>
            )}
          </div>
        </section>

        <section className="glass-card" style={{ padding: 24 }} aria-labelledby="idx-h">
          <span className="eyebrow">Data</span>
          <h2 id="idx-h" style={{ fontSize: '1.1rem', margin: '6px 0 14px' }}>Where these numbers come from</h2>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '70ch', marginBottom: 10 }}>
            Every loan, repayment and attestation is written to MongoDB when it happens, so it can be queried quickly.
          </p>
          <p style={{ color: 'var(--c-text-2)', maxWidth: '70ch', marginBottom: 16 }}>
            Stellar Horizon is the source of truth for XLM balances and transaction hashes.
          </p>
          <div className="num" style={{ fontSize: '0.78rem', color: 'var(--c-text-3)', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <span>/api/metrics</span>
            <span>/api/health</span>
            <span>Freshness: {m?.system?.dataFreshness ?? '—'}</span>
          </div>
        </section>
      </main>
    </div>
  );
}
