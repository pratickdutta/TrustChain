'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { usersAPI } from '@/lib/api';
import useWalletStore from '@/store/walletStore';
import { tierColor, tierLabel } from '@/lib/tiers';

export default function LeaderboardPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'global' | 'my-circles'>('global');
  const { pubKey, isConnected } = useWalletStore();

  useEffect(() => {
    setLoading(true);
    usersAPI.leaderboard(tab === 'my-circles' ? 'my-circles' : undefined).then(data => {
      setUsers(data);
      setLoading(false);
    }).catch(() => {
      setUsers([]);
      setLoading(false);
    });
  }, [tab, isConnected]);

  const TABS = [
    { key: 'global' as const, label: 'Everyone' },
    { key: 'my-circles' as const, label: 'My circles' },
  ];

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">Ranking</span>
            <h1>Leaderboard</h1>
            <p>Wallets ranked by trust score, from 0 to 1000.</p>
          </div>
        </header>

        <div role="tablist" aria-label="Leaderboard scope" style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          {TABS.map(t => {
            const locked = t.key === 'my-circles' && !isConnected;
            return (
              <button key={t.key} role="tab" aria-selected={tab === t.key} disabled={locked}
                onClick={() => setTab(t.key)}
                className={`btn ${tab === t.key ? 'btn-secondary' : 'btn-ghost'}`}
                title={locked ? 'Connect a wallet to see your circles' : undefined}>
                {t.label}
              </button>
            );
          })}
        </div>

        <section className="glass-card" style={{ overflowX: 'auto' }} aria-busy={loading}>
          {loading ? (
            <p className="loader-line" style={{ padding: 28 }}>Loading the leaderboard</p>
          ) : users.length === 0 ? (
            <div style={{ padding: 28 }}>
              <p style={{ color: 'var(--c-text-2)' }}>
                {tab === 'my-circles' ? 'Nobody in your circles has a score yet.' : 'No wallets have a score yet.'}
              </p>
            </div>
          ) : (
            <table className="data-table">
              <caption style={{ position: 'absolute', left: -9999 }}>Wallets ranked by trust score</caption>
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Wallet</th>
                  <th scope="col">Tier</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Score</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, idx) => {
                  const tier = user.score?.tier || 'establishing';
                  const isMe = user.stellarPublicKey === pubKey;
                  const rank = idx + 1;
                  const key: string = user.stellarPublicKey;
                  return (
                    <tr key={key} style={isMe ? { background: 'var(--c-surface-2)' } : undefined}>
                      <td className="num" style={{ fontWeight: 700, color: rank <= 3 ? 'var(--c-primary)' : 'var(--c-text-3)' }}>
                        {String(rank).padStart(2, '0')}
                      </td>
                      <td>
                        <div style={{ color: 'var(--c-text)', fontWeight: 500 }}>
                          {user.displayName}
                          {isMe && <span className="badge badge-primary" style={{ marginLeft: 10 }}>You</span>}
                        </div>
                        <a
                          className="link num"
                          href={`https://stellar.expert/explorer/testnet/account/${key}`}
                          target="_blank" rel="noopener noreferrer"
                          style={{ fontSize: '0.78rem' }}
                        >
                          {key.slice(0, 8)}...{key.slice(-4)}
                        </a>
                      </td>
                      <td style={{ color: tierColor(tier), fontWeight: 600 }}>{tierLabel(tier)}</td>
                      <td className="num" style={{ textAlign: 'right', color: 'var(--c-text)', fontWeight: 700 }}>
                        {user.score?.totalScore || 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <p style={{ marginTop: 20, fontSize: '0.85rem', color: 'var(--c-text-3)' }}>
          Scores are calculated from on-chain activity. Check any wallet on Stellar Expert.
        </p>
      </main>
    </div>
  );
}
