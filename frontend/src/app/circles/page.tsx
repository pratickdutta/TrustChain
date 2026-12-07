'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import useWalletStore from '@/store/walletStore';
import { circlesAPI, scoreAPI, poolsAPI } from '@/lib/api';
import { tierColor } from '@/lib/tiers';
import { Search, Copy, X, ChevronDown } from 'lucide-react';

function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onChange}
      style={{ width: 48, height: 26, flexShrink: 0, border: `1px solid ${on ? 'var(--c-primary)' : 'var(--c-border-hover)'}`, background: on ? 'color-mix(in srgb, var(--c-primary) 18%, transparent)' : 'var(--c-bg-alt)', position: 'relative', padding: 0 }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 25 : 3, width: 18, height: 18, background: on ? 'var(--c-primary)' : 'var(--c-text-3)', transition: 'left 0.15s var(--ease-out)' }} />
    </button>
  );
}

const fieldLabel: React.CSSProperties = { display: 'block', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--c-text-3)', marginBottom: 6 };
const subHead: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--c-text-3)' };
const toggleRow: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '10px 0', borderTop: '1px solid var(--c-border)' };
const accordionBtn: React.CSSProperties = { width: '100%', minHeight: 44, padding: '10px 16px', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--c-text)', fontFamily: 'var(--font-heading)', fontSize: '0.85rem', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 };

export default function CirclesPage() {
  const { pubKey, setScore, isConnected } = useWalletStore();
  const router = useRouter();
  const [circles, setCircles] = useState<any[]>([]);
  const [publicCircles, setPublicCircles] = useState<any[]>([]);
  const [selectedCircle, setSelectedCircle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingCircleDetail, setLoadingCircleDetail] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', circleRules: '', socialLink: '', isPublic: true });
  const [attestWeight, setAttestWeight] = useState(0.7);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<'mine' | 'public'>('mine');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [poolForm, setPoolForm] = useState({ openToOutside: true, manualApproval: false, minBorrowerScore: 300, maxLoanPerBorrower: 500 });
  const [savingPool, setSavingPool] = useState(false);
  const [showPoolPanel, setShowPoolPanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ circleRules: '', borrowApprovalEnabled: false, isPublic: true, socialLink: '' });
  const [savingSettings, setSavingSettings] = useState(false);
  const [userPoolDeposit, setUserPoolDeposit] = useState(0);
  const [userPoolInterest, setUserPoolInterest] = useState(0);
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [depositing, setDepositing] = useState(false);

  // Delete Circle states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteCodeStr, setDeleteCodeStr] = useState('');
  const [deleteInput, setDeleteInput] = useState('');
  const [deletingCircle, setDeletingCircle] = useState(false);

  // Pool dissolution payout state
  const [payoutResult, setPayoutResult] = useState<any>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('tc_token');
    const savedPubKey = localStorage.getItem('tc_pubkey');
    if (!savedToken || !savedPubKey) {
      setLoading(false);
      return;
    }
    load().then(async () => {
      const params = new URLSearchParams(window.location.search);
      const joinUci = params.get('join');
      if (joinUci) {
        setTab('public');
        setSearchQuery(joinUci);
        window.history.replaceState({}, '', window.location.pathname);

        setIsSearching(true);
        try {
          const res = await circlesAPI.searchByUCI(joinUci);
          setPublicCircles(res.filter((p: any) => !circles.find((m: any) => m.id === p.id)));
        } catch(e) {}
        setIsSearching(false);
      }
    });
  }, [isConnected]);

  async function load() {
    setLoading(true);
    try {
      const [mine, pub] = await Promise.all([circlesAPI.list(), circlesAPI.public()]);
      setCircles(mine);
      setPublicCircles(pub.filter((p: any) => !mine.find((m: any) => m.id === p.id)));
    } catch (e) {}
    setLoading(false);
  }

  async function loadCircle(id: string) {
    // Eagerly set the circle to provide instant visual feedback (fixes click lag)
    const placeholder = circles.find((c: any) => c.id === id) || publicCircles.find((c: any) => c.id === id);
    if (placeholder) {
      setSelectedCircle(placeholder);
    }

    setLoadingCircleDetail(true);
    try {
      const c = await circlesAPI.get(id);
      setSelectedCircle(c);
      setSettingsForm({ circleRules: c.circleRules || '', borrowApprovalEnabled: c.borrowApprovalEnabled || false, isPublic: c.isPublic ?? true, socialLink: c.socialLink || '' });

      if (c.isPool) {
        const d = await poolsAPI.getUserDeposit(id);
        setUserPoolDeposit(d.total);
        setUserPoolInterest(d.accruedInterest || 0);
      }
    } catch (e) {}
    setLoadingCircleDetail(false);
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setPublicCircles([]);
      load();
      return;
    }
    setIsSearching(true);
    try {
      let res;
      if (searchQuery.trim().toUpperCase().startsWith('UCI-') || searchQuery.trim().length === 16) {
        res = await circlesAPI.searchByUCI(searchQuery);
      } else {
        res = await circlesAPI.search(searchQuery);
      }
      setPublicCircles(res.filter((p: any) => !circles.find((m: any) => m.id === p.id)));
    } catch (e) {}
    setIsSearching(false);
  }

  async function createCircle() {
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      await circlesAPI.create(form);
      setForm({ name: '', description: '', circleRules: '', socialLink: '', isPublic: true });
      setMsg('Circle created successfully');
      load();
    } catch (e: any) { setMsg('Error: ' + e.message); }
    setCreating(false);
  }

  async function joinCircle(id: string, inviteCode?: string) {
    try {
      await circlesAPI.join(id, inviteCode);
      setMsg('Joined consensus circle successfully');
      load();
    } catch (e: any) { setMsg('Error: ' + e.message); }
  }

  async function attest(circleId: string, targetPubKey: string) {
    try {
      await circlesAPI.attest(circleId, targetPubKey, attestWeight);
      const s = await scoreAPI.recalculate();
      setScore(s);
      setMsg(`Attestation propagated for ${targetPubKey.slice(0, 6)} with weight ${attestWeight}`);
      loadCircle(circleId);
    } catch (e: any) { setMsg('Error: ' + e.message); }
  }

  const myMember = selectedCircle?.enrichedMembers?.find((m: any) => m.stellarPublicKey === pubKey);
  const isMember = !!selectedCircle && circles.some(c => c.id === selectedCircle.id);
  const list = tab === 'mine' ? circles : publicCircles;

  if (!isConnected && !loading) {
    return (
      <div style={{ minHeight: '100vh' }}>
        <Navbar />
        <main id="main" className="container page-content">
          <header className="page-header">
            <div>
              <span className="eyebrow">Circles</span>
              <h1>Trust circles</h1>
              <p>Groups of people who vouch for each other. Vouches raise your score.</p>
            </div>
          </header>
          <div className="glass-card" style={{ padding: 32, maxWidth: 520 }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Wallet not connected</h2>
            <p style={{ color: 'var(--c-text-2)', marginBottom: 24 }}>Connect a Stellar wallet to see your circles, join new ones and vouch for members.</p>
            <button type="button" onClick={() => window.dispatchEvent(new Event('tc:connect'))} className="btn btn-primary">Connect wallet</button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar />
      <main id="main" className="container page-content">
        <header className="page-header">
          <div>
            <span className="eyebrow">Circles</span>
            <h1>Trust circles</h1>
            <p>Join a circle, vouch for people you trust, and let their vouches count toward your score.</p>
          </div>
        </header>

        {msg && (
          <div className={`alert ${msg.includes('Error') ? 'alert-error' : 'alert-success'}`} role="status" style={{ marginBottom: 24, justifyContent: 'space-between' }}>
            <span>{msg}</span>
            <button type="button" aria-label="Dismiss message" onClick={() => setMsg('')} style={{ background: 'none', border: 'none', color: 'inherit', minWidth: 28, minHeight: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: selectedCircle ? 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))' : '1fr', gap: 24, alignItems: 'start' }}>
          {/* Left column */}
          <div style={{ minWidth: 0 }}>
            <section className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
              <span className="eyebrow" style={{ marginBottom: 6 }}>New</span>
              <h2 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Create a circle</h2>
              <div style={{ marginBottom: 12 }}>
                <label htmlFor="c-name" style={fieldLabel}>Name</label>
                <input id="c-name" className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label htmlFor="c-desc" style={fieldLabel}>Description (optional)</label>
                <textarea id="c-desc" className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ resize: 'vertical', minHeight: 60 }} />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label htmlFor="c-rules" style={fieldLabel}>Rules (optional)</label>
                <textarea id="c-rules" className="input" value={form.circleRules} onChange={e => setForm({ ...form, circleRules: e.target.value })} style={{ resize: 'vertical', minHeight: 60 }} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="c-social" style={fieldLabel}>Social link (optional)</label>
                <input id="c-social" className="input" placeholder="X or Discord URL" value={form.socialLink} onChange={e => setForm({ ...form, socialLink: e.target.value })} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, fontSize: '0.88rem', cursor: 'pointer', minHeight: 44 }}>
                <input type="checkbox" checked={form.isPublic} onChange={e => setForm({ ...form, isPublic: e.target.checked })} style={{ accentColor: 'var(--c-primary)', width: 18, height: 18 }} />
                <span>Public circle: anyone can request to join</span>
              </label>
              <button type="button" onClick={createCircle} disabled={creating || !form.name.trim()} className="btn btn-primary" style={{ width: '100%' }}>
                {creating ? 'Creating' : 'Create circle'}
              </button>
            </section>

            <div role="tablist" aria-label="Circle lists" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {(['mine', 'public'] as const).map(t => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); if (t === 'public' && !searchQuery) load(); }} className={`btn ${tab === t ? 'btn-secondary' : 'btn-ghost'}`} style={{ flex: 1 }}>
                  {t === 'mine' ? `My circles (${circles.length})` : 'Find a circle'}
                </button>
              ))}
            </div>

            {tab === 'public' && (
              <form onSubmit={handleSearch} style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label htmlFor="c-search" style={fieldLabel}>Search by name or UCI</label>
                  <input id="c-search" className="input" placeholder="UCI-XXXX-XXXX" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-secondary" disabled={isSearching} style={{ alignSelf: 'flex-end' }}>
                  <Search size={16} aria-hidden="true" /> Search
                </button>
              </form>
            )}

            {loading ? (
              <p className="loader-line">Loading circles</p>
            ) : (
              <div className="glass-card" style={{ padding: 0 }}>
                {list.map(circle => {
                  const selected = selectedCircle?.id === circle.id;
                  return (
                    <div key={circle.id} style={{ borderBottom: '1px solid var(--c-border)', borderLeft: `2px solid ${selected ? 'var(--c-primary)' : 'transparent'}`, background: selected ? 'var(--c-surface-2)' : 'transparent', padding: '16px 20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => loadCircle(circle.id)} aria-pressed={selected} style={{ background: 'none', border: 'none', textAlign: 'left', color: 'inherit', padding: 0, minHeight: 44, flex: 1, minWidth: 160 }}>
                          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--c-text)', marginBottom: 6 }}>{circle.name}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className="num" style={{ fontSize: '0.8rem', color: 'var(--c-text-3)' }}>{circle.memberCount || circle.members?.length || 0} members</span>
                            <span className={`badge ${circle.isPublic ? 'badge-live' : 'badge-muted'}`}>{circle.isPublic ? 'Public' : 'Private'}</span>
                          </div>
                        </button>
                        {tab === 'public' && (
                          <button type="button" onClick={() => joinCircle(circle.id)} className="btn btn-secondary">Join</button>
                        )}
                      </div>
                      {circle.description && (
                        <p style={{ marginTop: 10, fontSize: '0.86rem', color: 'var(--c-text-2)' }}>{circle.description}</p>
                      )}
                      {circle.socialLink && (
                        <div style={{ marginTop: 8, fontSize: '0.82rem' }}>
                          <a className="link" href={circle.socialLink.startsWith('http') ? circle.socialLink : `https://${circle.socialLink}`} target="_blank" rel="noreferrer">Contact owner</a>
                        </div>
                      )}
                      {tab === 'mine' && circle.inviteCode && (
                        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--c-text-2)' }}>
                          <span>Invite code</span>
                          <span className="mono">{circle.inviteCode}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
                {list.length === 0 && (
                  <div style={{ padding: 32, color: 'var(--c-text-2)', fontSize: '0.92rem' }}>
                    {tab === 'mine' ? 'You are not in any circle yet. Create one above or find one to join.' : 'No public circles found. Try a different name or a UCI.'}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: circle detail */}
          {selectedCircle && (
            <section className="glass-card" style={{ padding: 24, position: 'sticky', top: 'calc(var(--nav-h) + 16px)', minWidth: 0 }} aria-label={`Circle ${selectedCircle.name}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
                <div>
                  <span className="eyebrow">Circle</span>
                  <h2 style={{ fontSize: '1.3rem', marginTop: 6 }}>{selectedCircle.name}</h2>
                  {loadingCircleDetail && <p className="loader-line" style={{ marginTop: 6 }}>Loading members</p>}
                </div>
                <button type="button" aria-label="Close circle details" onClick={() => setSelectedCircle(null)} className="btn btn-ghost" style={{ padding: 0, width: 44 }}><X size={18} /></button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <span className="mono">UCI {selectedCircle.uci}</span>
                {(selectedCircle.isPublic || selectedCircle.creatorId === pubKey) && (
                  <button type="button" className="btn btn-ghost" style={{ minHeight: 36, padding: '4px 12px', fontSize: '0.75rem' }} onClick={() => {
                    const url = new URL(window.location.href);
                    url.searchParams.set('join', selectedCircle.uci);
                    navigator.clipboard.writeText(url.toString());
                    setMsg('Join link copied to clipboard!');
                  }}>
                    <Copy size={14} aria-hidden="true" /> Copy join link
                  </button>
                )}
              </div>

              {selectedCircle.creatorId === pubKey && (
                <>
                  <div style={{ border: '1px solid var(--c-border)', marginBottom: 12 }}>
                    <button type="button" aria-expanded={showSettingsPanel} onClick={() => setShowSettingsPanel(s => !s)} style={accordionBtn}>
                      <span>Circle settings</span>
                      <ChevronDown size={16} aria-hidden="true" style={{ transform: showSettingsPanel ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                    </button>

                    {showSettingsPanel && (
                      <div style={{ padding: 16, background: 'var(--c-bg-alt)', borderTop: '1px solid var(--c-border)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                          <label htmlFor="s-rules" style={fieldLabel}>Circle rules</label>
                          <textarea id="s-rules" className="input" value={settingsForm.circleRules} onChange={e => setSettingsForm({ ...settingsForm, circleRules: e.target.value })} style={{ minHeight: 60, resize: 'vertical' }} />
                        </div>
                        <div>
                          <label htmlFor="s-social" style={fieldLabel}>Social link</label>
                          <input id="s-social" className="input" value={settingsForm.socialLink} placeholder="https://x.com/yourhandle" onChange={e => setSettingsForm({ ...settingsForm, socialLink: e.target.value })} />
                        </div>
                        <div style={toggleRow}>
                          <span style={{ fontSize: '0.88rem', color: 'var(--c-text-2)' }}>Public circle (listed in the directory)</span>
                          <Toggle on={settingsForm.isPublic} label="Public circle" onChange={() => setSettingsForm({ ...settingsForm, isPublic: !settingsForm.isPublic })} />
                        </div>
                        <div style={toggleRow}>
                          <span style={{ fontSize: '0.88rem', color: 'var(--c-text-2)' }}>Require owner approval for borrows</span>
                          <Toggle on={settingsForm.borrowApprovalEnabled} label="Require owner approval for borrows" onChange={() => setSettingsForm({ ...settingsForm, borrowApprovalEnabled: !settingsForm.borrowApprovalEnabled })} />
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--c-text-3)' }}>
                          Borrow approval is only available to Platinum-tier owners.
                          {myMember?.tier !== 'platinum' && ' Your current tier does not qualify.'}
                        </p>

                        <button type="button"
                          onClick={async () => {
                            setSavingSettings(true);
                            try {
                              await circlesAPI.patch(selectedCircle.id, { circleRules: settingsForm.circleRules, borrowApprovalEnabled: settingsForm.borrowApprovalEnabled, isPublic: settingsForm.isPublic, socialLink: settingsForm.socialLink });
                              setMsg('Settings saved!');
                              await loadCircle(selectedCircle.id);
                            } catch (e: any) { setMsg('Error: ' + e.message); }
                            setSavingSettings(false);
                          }}
                          disabled={savingSettings}
                          className="btn btn-secondary">
                          {savingSettings ? 'Saving' : 'Save settings'}
                        </button>

                        <div style={{ marginTop: 8, paddingTop: 16, borderTop: '1px solid color-mix(in srgb, var(--c-danger) 40%, transparent)' }}>
                          <div style={{ ...subHead, color: 'var(--c-danger)', marginBottom: 10 }}>Danger zone</div>

                          {selectedCircle.isPool ? (
                            <p className="alert alert-warning">Deletion is disabled while this circle runs a money pool. Dissolve the pool first.</p>
                          ) : !showDeleteConfirm ? (
                            <button type="button"
                              onClick={() => {
                                setShowDeleteConfirm(true);
                                setDeleteCodeStr(Math.random().toString(36).substring(2, 10).toUpperCase());
                                setDeleteInput('');
                              }}
                              className="btn btn-danger" style={{ width: '100%' }}>
                              Delete circle
                            </button>
                          ) : (
                            <div style={{ border: '1px solid color-mix(in srgb, var(--c-danger) 40%, transparent)', padding: 16 }}>
                              <p style={{ fontSize: '0.82rem', color: 'var(--c-text-2)', marginBottom: 12 }}>
                                This is permanent. All members are removed. Type the 8-character code below to confirm.
                              </p>
                              <div className="num" style={{ fontSize: '1.1rem', fontWeight: 700, textAlign: 'center', letterSpacing: '0.2em', marginBottom: 12, userSelect: 'none', background: 'var(--c-surface-2)', padding: 8 }}>
                                {deleteCodeStr}
                              </div>
                              <label htmlFor="del-code" style={fieldLabel}>Confirmation code</label>
                              <input id="del-code" className="input num" value={deleteInput} onChange={e => setDeleteInput(e.target.value.toUpperCase())}
                                style={{ textAlign: 'center', marginBottom: 12, borderColor: deleteInput === deleteCodeStr ? 'var(--c-secondary)' : undefined }} />
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button type="button" onClick={() => setShowDeleteConfirm(false)} className="btn btn-ghost" style={{ flex: 1 }}>Cancel</button>
                                <button type="button"
                                  onClick={async () => {
                                    if (deleteInput !== deleteCodeStr) return;
                                    setDeletingCircle(true);
                                    try {
                                      await circlesAPI.delete(selectedCircle.id);
                                      setMsg('Circle deleted successfully.');
                                      setSelectedCircle(null);
                                      load();
                                    } catch (e: any) { setMsg('Error: ' + e.message); }
                                    setDeletingCircle(false);
                                  }}
                                  disabled={deleteInput !== deleteCodeStr || deletingCircle}
                                  className="btn btn-danger" style={{ flex: 1 }}>
                                  {deletingCircle ? 'Deleting' : 'Confirm delete'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ border: '1px solid var(--c-border)', marginBottom: 20 }}>
                    <button type="button" aria-expanded={showPoolPanel}
                      onClick={() => {
                        setShowPoolPanel(s => !s);
                        if (selectedCircle.isPool) {
                          setPoolForm({
                            openToOutside: selectedCircle.poolOpenToOutside ?? true,
                            manualApproval: selectedCircle.poolManualApproval ?? false,
                            minBorrowerScore: selectedCircle.poolMinBorrowerScore ?? 300,
                            maxLoanPerBorrower: selectedCircle.poolMaxLoanPerBorrower ?? 500,
                          });
                        }
                      }}
                      style={accordionBtn}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {selectedCircle.isPool ? 'Money pool' : 'Enable money pool'}
                        {selectedCircle.isPool && <span className="badge badge-live">Active</span>}
                      </span>
                      <ChevronDown size={16} aria-hidden="true" style={{ transform: showPoolPanel ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                    </button>

                    {showPoolPanel && (
                      <div style={{ padding: 16, background: 'var(--c-bg-alt)', borderTop: '1px solid var(--c-border)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <p style={{ fontSize: '0.82rem', color: 'var(--c-text-3)' }}>
                          A money pool lets members deposit XLM that funds loans to borrowers, and lenders earn a share of the interest.
                        </p>

                        <div style={{ ...toggleRow, borderTop: 'none' }}>
                          <span style={{ fontSize: '0.88rem', color: 'var(--c-text-2)' }}>Open to outside borrowers</span>
                          <Toggle on={poolForm.openToOutside} label="Open to outside borrowers" onChange={() => setPoolForm(f => ({ ...f, openToOutside: !f.openToOutside }))} />
                        </div>

                        <div>
                          <label htmlFor="p-min" style={fieldLabel}>Minimum borrower score</label>
                          <input id="p-min" type="number" className="input num" value={poolForm.minBorrowerScore}
                            onChange={e => setPoolForm(f => ({ ...f, minBorrowerScore: parseInt(e.target.value) }))} />
                        </div>

                        <div>
                          <label htmlFor="p-max" style={fieldLabel}>Max loan per borrower (XLM)</label>
                          <input id="p-max" type="number" className="input num" value={poolForm.maxLoanPerBorrower}
                            onChange={e => setPoolForm(f => ({ ...f, maxLoanPerBorrower: parseFloat(e.target.value) }))} />
                        </div>

                        <p style={{ fontSize: '0.78rem', color: 'var(--c-text-3)' }}>
                          Manual approval is only available to Platinum-tier owners.
                          {myMember?.tier !== 'platinum' && ' Your current tier does not qualify.'}
                        </p>

                        <button type="button"
                          onClick={async () => {
                            setSavingPool(true);
                            try {
                              await poolsAPI.updateSettings(selectedCircle.id, poolForm);
                              setMsg('MoneyPool settings saved!');
                              await loadCircle(selectedCircle.id);
                            } catch (e: any) { setMsg('Error: ' + e.message); }
                            setSavingPool(false);
                          }}
                          disabled={savingPool}
                          className="btn btn-secondary">
                          {savingPool ? 'Saving' : selectedCircle.isPool ? 'Save pool settings' : 'Activate money pool'}
                        </button>

                        {selectedCircle.isPool && (
                          <div style={{ borderTop: '1px solid var(--c-border)', paddingTop: 14 }}>
                            <p style={{ fontSize: '0.8rem', color: 'var(--c-text-3)', marginBottom: 10 }}>
                              Dissolving the pool pays every lender their deposit plus earned interest, then closes the pool for good.
                            </p>
                            <button type="button"
                              onClick={async () => {
                                if (!confirm('Are you sure? This will distribute all capital + interest to lenders and permanently close the MoneyPool.')) return;
                                setSavingPool(true);
                                try {
                                  const result = await poolsAPI.disablePool(selectedCircle.id);
                                  setPayoutResult(result);
                                  setMsg(`MoneyPool dissolved. ${result.payouts?.length ?? 0} lender(s) paid out.`);
                                  setShowPoolPanel(false);
                                  await loadCircle(selectedCircle.id);
                                } catch (e: any) { setMsg('Error: ' + e.message); }
                                setSavingPool(false);
                              }}
                              disabled={savingPool}
                              className="btn btn-danger">
                              {savingPool ? 'Processing' : 'Dissolve pool and pay out'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              {selectedCircle.isPool && (
                <section style={{ border: '1px solid var(--c-border)', padding: 16, marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, marginBottom: 16 }}>
                    <h3 style={{ fontSize: '0.95rem', textTransform: 'uppercase' }}>Pool capital</h3>
                    <div style={{ textAlign: 'right' }}>
                      <div style={subHead}>Liquidity</div>
                      <div className="num" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--c-secondary)' }}>{selectedCircle.poolBalance?.toFixed(2) || '0.00'} XLM</div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--c-border)', paddingTop: 14, marginBottom: 14 }}>
                    <div style={subHead}>Your contribution</div>
                    <div className="num" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--c-text)' }}>{userPoolDeposit.toFixed(2)} XLM</div>
                    {userPoolInterest > 0 && (
                      <div className="num" style={{ fontSize: '0.8rem', color: 'var(--c-secondary)', marginTop: 2 }}>+ {userPoolInterest.toFixed(4)} XLM interest</div>
                    )}
                  </div>

                  <label htmlFor="pool-amt" style={fieldLabel}>Amount (XLM)</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input id="pool-amt" type="number" className="input num" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} style={{ flex: 1, minWidth: 120 }} />
                    <button type="button"
                      onClick={async () => {
                        if (!depositAmount || parseFloat(depositAmount) <= 0) return;
                        setDepositing(true);
                        try {
                          await poolsAPI.deposit(selectedCircle.id, parseFloat(depositAmount));
                          setMsg(`Successfully deposited ${depositAmount} XLM to pool`);
                          setDepositAmount('');
                          await loadCircle(selectedCircle.id);
                        } catch (e: any) { setMsg('Error: ' + e.message); }
                        setDepositing(false);
                      }}
                      disabled={depositing}
                      className="btn btn-secondary">
                      {depositing ? 'Depositing' : 'Deposit'}
                    </button>
                    {userPoolDeposit > 0 && (
                      <button type="button"
                        onClick={async () => {
                          if (!depositAmount || parseFloat(depositAmount) <= 0) return;
                          setWithdrawing(true);
                          try {
                            await poolsAPI.withdraw(selectedCircle.id, parseFloat(depositAmount));
                            setMsg(`Successfully withdrawn ${depositAmount} XLM from pool`);
                            setDepositAmount('');
                            await loadCircle(selectedCircle.id);
                          } catch (e: any) { setMsg('Error: ' + e.message); }
                          setWithdrawing(false);
                        }}
                        disabled={withdrawing}
                        className="btn btn-ghost">
                        {withdrawing ? 'Withdrawing' : 'Withdraw'}
                      </button>
                    )}
                  </div>

                  <ul style={{ marginTop: 14, paddingLeft: 18, fontSize: '0.8rem', color: 'var(--c-text-3)' }}>
                    <li>Deposits add to the circle&apos;s lending liquidity.</li>
                    <li>You earn a share of the interest the pool collects, in proportion to your deposit.</li>
                    <li>Withdrawals depend on the liquidity currently available.</li>
                  </ul>
                </section>
              )}

              {payoutResult && (
                <section style={{ border: '1px solid var(--c-secondary)', padding: 16, marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ fontSize: '0.95rem', textTransform: 'uppercase', color: 'var(--c-secondary)' }}>Pool dissolved: payout summary</h3>
                    <button type="button" aria-label="Dismiss payout summary" onClick={() => setPayoutResult(null)} className="btn btn-ghost" style={{ minHeight: 36, width: 36, padding: 0 }}><X size={16} /></button>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--c-text-3)', marginBottom: 12 }}>
                    Total interest distributed: <span className="num" style={{ color: 'var(--c-secondary)' }}>{payoutResult.totalInterestEarned?.toFixed(4) ?? '0'} XLM</span>
                  </p>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead><tr><th>Lender</th><th>Principal</th><th>Interest</th><th>Total</th></tr></thead>
                      <tbody>
                        {(payoutResult.payouts || []).map((p: any, i: number) => (
                          <tr key={i}>
                            <td className="num">{p.userId.slice(0, 8)}…</td>
                            <td className="num">{p.principal.toFixed(2)}</td>
                            <td className="num" style={{ color: 'var(--c-secondary)' }}>{p.interest.toFixed(4)}</td>
                            <td className="num" style={{ color: 'var(--c-text)' }}>{p.total.toFixed(4)} XLM</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {(payoutResult.payouts || []).length === 0 && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--c-text-3)' }}>No deposits on record, so there is nothing to pay out.</p>
                  )}
                </section>
              )}

              {selectedCircle.creatorId === pubKey && selectedCircle.enrichedPendingMembers?.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ ...subHead, color: 'var(--c-warning)', marginBottom: 8 }}>
                    Pending join requests ({selectedCircle.enrichedPendingMembers.length})
                  </div>
                  <div style={{ borderTop: '1px solid var(--c-border)' }}>
                    {selectedCircle.enrichedPendingMembers.map((member: any) => (
                      <div key={member.stellarPublicKey} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '12px 0', borderBottom: '1px solid var(--c-border)' }}>
                        <div style={{ flex: 1, minWidth: 140 }}>
                          <div style={{ fontWeight: 600, color: 'var(--c-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{member.displayName}</div>
                          <div className="num" style={{ fontSize: '0.78rem', color: 'var(--c-secondary)' }}>{member.stellarPublicKey.slice(0, 8)}...</div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button"
                            onClick={async () => {
                              try {
                                await circlesAPI.approveJoin(selectedCircle.id, member.stellarPublicKey, 'APPROVE');
                                setMsg('Join request approved');
                                loadCircle(selectedCircle.id);
                              } catch (e: any) { setMsg('Error: ' + e.message); }
                            }}
                            className="btn btn-secondary">Approve</button>
                          <button type="button"
                            onClick={async () => {
                              try {
                                await circlesAPI.approveJoin(selectedCircle.id, member.stellarPublicKey, 'REJECT');
                                setMsg('Join request rejected');
                                loadCircle(selectedCircle.id);
                              } catch (e: any) { setMsg('Error: ' + e.message); }
                            }}
                            className="btn btn-ghost">Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ ...subHead, marginBottom: 8 }}>Members ({selectedCircle.enrichedMembers?.length || 0})</div>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Member</th><th>Score</th>{isMember && <th><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Actions</span></th>}</tr></thead>
                  <tbody>
                    {(selectedCircle.enrichedMembers || []).map((member: any) => {
                      const tColor = tierColor(member.tier);
                      return (
                        <tr key={member.stellarPublicKey}>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--c-text)' }}>{member.displayName}</div>
                            <div className="num" style={{ fontSize: '0.75rem', color: 'var(--c-secondary)' }}>{member.stellarPublicKey.slice(0, 8)}...</div>
                          </td>
                          <td>
                            <div className="num" style={{ fontSize: '1.05rem', fontWeight: 700, color: tColor }}>{member.score}</div>
                            <div style={{ ...subHead, fontSize: '0.64rem', color: tColor }}>{member.tier}</div>
                          </td>
                          {isMember && (
                            <td style={{ textAlign: 'right' }}>
                              {member.stellarPublicKey !== pubKey && (
                                <button type="button" onClick={() => attest(selectedCircle.id, member.stellarPublicKey)} className="btn btn-secondary" title={`Vouch with weight ${attestWeight}`}>
                                  Vouch
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {isMember && (
                <div style={{ marginTop: 20, padding: 16, border: '1px solid var(--c-border)', background: 'var(--c-bg-alt)' }}>
                  <label htmlFor="att-weight" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: '0.88rem' }}>
                    <span>Vouch strength</span>
                    <span className="num" style={{ color: 'var(--c-primary)', fontWeight: 700 }}>{attestWeight}</span>
                  </label>
                  <input id="att-weight" type="range" min="0.1" max="1" step="0.1" value={attestWeight}
                    onChange={e => setAttestWeight(parseFloat(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--c-primary)', marginBottom: 8 }} />
                  <div className="num" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--c-text-3)' }}>
                    <span>Light (0.1)</span><span>Strong (1.0)</span>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
