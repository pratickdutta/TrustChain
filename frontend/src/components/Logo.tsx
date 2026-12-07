// TrustChain mark: two interlocked square links, drawn in code (replaces the old purple PNG).
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="3" y="9" width="16" height="14" stroke="var(--c-primary)" strokeWidth="2.5" />
      <rect x="13" y="9" width="16" height="14" stroke="var(--c-secondary)" strokeWidth="2.5" />
      <rect x="13" y="9" width="6" height="2.5" fill="var(--c-primary)" />
    </svg>
  );
}

export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} />
      <span style={{
        fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '1.05rem',
        letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--c-text)',
      }}>
        Trust<span style={{ color: 'var(--c-primary)' }}>Chain</span>
      </span>
    </span>
  );
}
