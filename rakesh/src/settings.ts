import S from '../invite.settings.json';

/**
 * Timings and music for this invite, from ../invite.settings.json.
 * The Admin site edits that file and deploys it; values are read at build time, so a change goes live after a deploy.
 */
export type InviteSettings = {
  autoAdvance: boolean;
  scratchDelayMs: number;
  startDelayMs: number;
  glideMs: number;
  defaultHoldMs: number;
  replayHeroHoldMs: number;
  pages: {id: string; label: string; holdMs: number}[];
  music: {enabled: boolean; file: string; title: string; volume: number; fadeInSec: number; startAtSec: number; loop: boolean};
};

// Admin shares scratchDelayMs and replayHeroHoldMs across invitations. Rakesh uses neither.
export const SETTINGS: InviteSettings = S;
export const OPENING = {cameraDelay: 645, revealDelay: 970, duration: 1775} as const;

/** Milliseconds a page is held during auto-advance. */
export const holdOf = (id: string) => SETTINGS.pages.find((p) => p.id === id)?.holdMs ?? SETTINGS.defaultHoldMs;

export const glideTo = (id: string) => Math.max(1, Math.min(SETTINGS.glideMs, holdOf(id)));
