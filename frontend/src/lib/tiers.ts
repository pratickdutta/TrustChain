// Single source of truth for score tiers (thresholds match lib/creditEngine.ts getTier).
export type TierId = 'establishing' | 'building' | 'bronze' | 'silver' | 'gold' | 'platinum';

export const TIERS: { id: TierId; label: string; min: number; max: number; color: string }[] = [
  { id: 'establishing', label: 'Establishing', min: 0,   max: 299,  color: '#FF3B4E' },
  { id: 'building',     label: 'Building',     min: 300, max: 449,  color: '#FF7A1A' },
  { id: 'bronze',       label: 'Bronze',       min: 450, max: 599,  color: '#FFB020' },
  { id: 'silver',       label: 'Silver',       min: 600, max: 749,  color: '#B3BAC5' },
  { id: 'gold',         label: 'Gold',         min: 750, max: 899,  color: '#F3E600' },
  { id: 'platinum',     label: 'Platinum',     min: 900, max: 1000, color: '#00E1FF' },
];

export const TIER_COLORS: Record<string, string> = Object.fromEntries(TIERS.map(t => [t.id, t.color]));

export function tierColor(tier?: string | null): string {
  return (tier && TIER_COLORS[tier]) || '#8A929E';
}

export function tierLabel(tier?: string | null): string {
  return TIERS.find(t => t.id === tier)?.label ?? 'Unrated';
}
