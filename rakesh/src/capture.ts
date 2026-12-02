import {glideTo, holdOf, OPENING, SETTINGS} from './settings';
import type {GardenWorld} from './three/world';

export const COVER_HOLD_MS = 3650;
const ease = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

type Elements = {
  chapters: HTMLElement; cover: HTMLElement; coverCopy: HTMLElement;
  pages: HTMLElement[]; copies: HTMLElement[]; setActive: (index: number) => void;
};

export type VideoCapture = {duration: number; frame: (ms: number) => void};

export function createVideo({chapters, cover, coverCopy, pages, copies, setActive}: Elements, world?: GardenWorld): VideoCapture {
  const starts = [COVER_HOLD_MS + OPENING.duration];
  const holds = pages.map((page, index) => holdOf(page.id) + (index === 0 ? SETTINGS.startDelayMs : 0));
  for (let i = 1; i < pages.length; i++) starts.push(starts[i - 1] + holds[i - 1] + glideTo(pages[i].id));
  const duration = starts.at(-1)! + holds.at(-1)!;
  let time = 0;
  let opened = false;
  let active = -1;
  world?.setClock(() => time, true);
  chapters.inert = false;
  chapters.classList.add('gliding');

  function pauseAt(copy: HTMLElement, elapsed: number) {
    for (const animation of copy.getAnimations({subtree: true})) {
      animation.pause();
      animation.currentTime = Math.max(0, elapsed);
    }
  }

  function frame(ms: number) {
    time = Math.max(0, Math.min(duration, ms));
    const sinceOpen = time - COVER_HOLD_MS;
    if (sinceOpen >= 0 && !opened) world?.open(true, COVER_HOLD_MS);
    if (sinceOpen < 0 && opened) world?.close();
    opened = sinceOpen >= 0;

    const coverGone = sinceOpen >= OPENING.duration;
    cover.classList.toggle('dismissed', coverGone);
    cover.style.opacity = String(1 - ease(clamp(sinceOpen / OPENING.duration)));
    pauseAt(coverCopy, time);

    const passed = starts.reduce((last, start, index) => time >= start ? index : last, -1);
    const index = Math.max(0, passed);
    const transition = index < pages.length - 1 ? clamp((time - starts[index] - holds[index]) / glideTo(pages[index+1].id)) : 0;
    const eased = ease(transition);
    const shown = Math.min(pages.length - 1, index + Number(transition > .72));
    if (shown !== active) {
      active = shown;
      setActive(shown);
    }
    const revealStart = shown === 0 ? COVER_HOLD_MS + OPENING.revealDelay : starts[shown];
    pauseAt(copies[shown], time - revealStart);
    const from = pages[index].offsetTop;
    const to = pages[Math.min(pages.length - 1, index + 1)].offsetTop;
    chapters.scrollTo({top: from + (to - from) * eased, behavior: 'instant'});

    const fromCover = ease(clamp((sinceOpen - OPENING.cameraDelay) / (OPENING.duration - OPENING.cameraDelay)));
    const progress = passed < 0 ? fromCover : index + 1 + eased;
    const held = passed < 0 || transition > 0 ? 0 : clamp((time - starts[index]) / 8000);
    world?.follow(progress, true, held);
  }

  frame(0);
  return {duration, frame};
}
