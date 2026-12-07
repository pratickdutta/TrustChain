'use client';
import { useEffect, useState } from 'react';
import { tierColor, tierLabel } from '@/lib/tiers';

interface ScoreGaugeProps {
  totalScore: number;
  trustScore: number;
  behaviorScore: number;
  activityScore: number;
  tier: string;
  size?: 'sm' | 'md' | 'lg';
}

const BARS = [
  { key: 'trust', label: 'Trust', max: 400, color: 'var(--c-primary)' },
  { key: 'behavior', label: 'Behavior', max: 400, color: 'var(--c-secondary)' },
  { key: 'activity', label: 'Activity', max: 200, color: 'var(--c-accent)' },
];

const SEGMENTS = 20;
const COUNT_UP_MS = 700;

export default function ScoreGauge({ totalScore, trustScore, behaviorScore, activityScore, tier, size = 'md' }: ScoreGaugeProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setDisplayScore(totalScore);
      setReady(true);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(totalScore * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const id = setTimeout(() => setReady(true), 50);
    return () => { cancelAnimationFrame(raf); clearTimeout(id); };
  }, [totalScore]);

  const color = tierColor(tier);

  const R = size === 'lg' ? 96 : size === 'md' ? 76 : 56;
  const SW = size === 'lg' ? 8 : 6;
  const SVG = (R + SW + 6) * 2;
  const C = SVG / 2;
  const circ = 2 * Math.PI * R;
  const ARC = circ * 0.75;
  const OFFSET = circ * 0.125;

  const filled = ready ? Math.min(1, totalScore / 1000) * ARC : 0;

  const vals: Record<string, number> = {
    trust: trustScore, behavior: behaviorScore, activity: activityScore,
  };

  return (
    <div className="sg">
      <style>{`
        .sg { width: 100%; }
        .sg-dial { display: flex; flex-direction: column; align-items: center; margin-bottom: 24px; }
        .sg-readout { margin-top: -8px; text-align: center; }
        .sg-tier { margin-top: 10px; }
        .sg-bars { display: flex; flex-direction: column; gap: 16px; }
        .sg-row-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; }
        .sg-label { font-family: var(--font-mono); font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--c-text-3); }
        .sg-val { font-family: var(--font-mono); font-size: 0.85rem; color: var(--c-text); font-variant-numeric: tabular-nums; }
        .sg-val span { color: var(--c-text-3); }
        .sg-seg { display: grid; grid-template-columns: repeat(${SEGMENTS}, 1fr); gap: 2px; height: 6px; }
        .sg-seg i { background: var(--c-surface-2); display: block; }
        .sg-seg i.on { background: var(--sg-c); }
      `}</style>

      <div className="sg-dial">
        <svg width={SVG} height={SVG} viewBox={`0 0 ${SVG} ${SVG}`} style={{ display: 'block' }} role="img" aria-label={`Score ${totalScore} out of 1000, tier ${tierLabel(tier)}`}>
          <circle
            cx={C} cy={C} r={R} fill="none"
            stroke="var(--c-surface-2)" strokeWidth={SW}
            strokeDasharray={`${ARC} ${circ - ARC}`}
            strokeDashoffset={-OFFSET}
            transform={`rotate(135, ${C}, ${C})`}
          />
          <circle
            cx={C} cy={C} r={R} fill="none"
            stroke={color} strokeWidth={SW}
            strokeDasharray={`${filled} ${circ - filled}`}
            strokeDashoffset={-OFFSET}
            transform={`rotate(135, ${C}, ${C})`}
            style={{ transition: 'stroke-dasharray 0.7s var(--ease-out)' }}
          />
          <text x={C} y={C + (size === 'lg' ? 8 : 6)} textAnchor="middle"
            fill={color}
            fontSize={size === 'lg' ? 52 : 38}
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {displayScore}
          </text>
          <text x={C} y={C + (size === 'lg' ? 34 : 28)} textAnchor="middle"
            fill="var(--c-text-3)" fontSize={11}
            fontFamily="var(--font-mono)" letterSpacing="0.12em"
          >/ 1000</text>
        </svg>

        <div className="sg-readout sg-tier">
          <span className="badge badge-muted" style={{ color, borderColor: `color-mix(in srgb, ${color} 45%, transparent)` }}>
            {tierLabel(tier)}
          </span>
        </div>
      </div>

      <div className="sg-bars">
        {BARS.map(bar => {
          const val = vals[bar.key] || 0;
          const on = Math.round(Math.min(1, val / bar.max) * SEGMENTS);
          return (
            <div key={bar.key}>
              <div className="sg-row-head">
                <span className="sg-label">{bar.label}</span>
                <span className="sg-val">{val} <span>/ {bar.max}</span></span>
              </div>
              <div className="sg-seg" style={{ ['--sg-c' as string]: bar.color }} role="img" aria-label={`${bar.label} ${val} of ${bar.max}`}>
                {Array.from({ length: SEGMENTS }, (_, i) => (
                  <i key={i} className={ready && i < on ? 'on' : ''} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
