export type Tier = 'low' | 'mid' | 'high';

export const QUALITY = {
  low: {dpr: 1, shadows: 0, particles: .5, post: false},
  mid: {dpr: 1.5, shadows: 1024, particles: 1, post: false},
  high: {dpr: 2, shadows: 2048, particles: 1.5, post: true},
} as const;

export function requestedTier(query: string): Tier | undefined {
  const value = new URLSearchParams(query).get('q');
  return value === 'low' || value === 'mid' || value === 'high' ? value : undefined;
}

export function tierFromProbe(frameTime: number): Tier {
  if (frameTime > 25) return 'low';
  return frameTime < 17.3 ? 'high' : 'mid';
}
