import {execSync, spawn} from 'node:child_process';
import {mkdir, stat} from 'node:fs/promises';
import {dirname} from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {captureWithBrowser} from './capture-browser.ts';
import {COVER_HOLD_MS, type VideoCapture} from '../src/capture.ts';
import {SETTINGS} from '../src/settings.ts';

// Default: 1080 × 1920 at 30 fps (the same size as the other invitations). The page is laid out at 360 × 640 and
// rendered at 3× so the 3D scene stays sharp. --quick is a small 360 × 640 preview; --sample is a 7 s check.
const sample = process.argv.includes('--sample');
const quick = sample || process.argv.includes('--quick');
const noBuild = process.argv.includes('--no-build');
const viewport = {width: 360, height: 640};
const scale = quick ? 1 : 3;
const fps = sample ? 12 : quick ? 24 : 30;
const path = sample ? 'qa/recording-sample.mp4' : 'recordings/rakesh-naming-ceremony.mp4';
const MAX_MB = 25;
await mkdir(dirname(path), {recursive: true});

// Settings (timings and song) are baked into dist/ at build time, so rebuild first. This stops a stale recording.
if (!noBuild) execSync('npm run build', {stdio: 'inherit'});

await captureWithBrowser(viewport, scale, async (page, url) => {
  await page.goto(`${url}?video&capture&q=${quick ? 'low' : 'mid'}`);
  await page.waitForFunction(() => '__capture' in window && document.body.classList.contains('world-ready'));
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const timeline = await page.evaluate(() => (window as unknown as {__capture: VideoCapture}).__capture.duration);
  const duration = sample ? Math.min(7000, timeline) : timeline;
  const total = Math.ceil(duration * fps / 1000);
  const track = SETTINGS.music;
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0'];
  if (track.enabled) {
    if (track.loop) args.push('-stream_loop', '-1');
    args.push('-ss', String(track.startAtSec), '-i', `public/${track.file}`);
    const audio = [`adelay=${COVER_HOLD_MS}:all=1`, `volume=${track.volume}`];
    if (track.fadeInSec) audio.push(`afade=t=in:st=${COVER_HOLD_MS / 1000}:d=${track.fadeInSec}`);
    audio.push(`afade=t=out:st=${Math.max(0, duration / 1000 - .8)}:d=0.8`);
    args.push('-af', audio.join(','), '-c:a', 'aac', '-b:a', '128k');
  }
  args.push('-t', String(total / fps), '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path);
  const ffmpeg = spawn('ffmpeg', args, {stdio: ['pipe', 'ignore', 'inherit']});
  const exited = new Promise<number | null>((resolve) => {
    ffmpeg.once('close', resolve);
    ffmpeg.once('error', () => resolve(null));
  });
  async function* frames() {
    for (let frame = 0; frame < total; frame++) {
      await page.evaluate((time) => (window as unknown as {__capture: VideoCapture}).__capture.frame(time), frame * 1000 / fps);
      yield await page.screenshot({type: 'jpeg', quality: 93, timeout: 15_000});
      if (frame > 0 && frame % (fps * 5) === 0) console.log(`Encoded ${Math.round(frame / total * 100)}%`);
    }
  }
  try {
    await pipeline(Readable.from(frames()), ffmpeg.stdin);
    if (await exited !== 0) throw new Error('FFmpeg failed to encode the invitation');
  } finally {
    if (ffmpeg.exitCode === null) ffmpeg.kill();
  }
});
const mb = (await stat(path)).size / 1024 / 1024;
console.log(`Wrote ${path} (${viewport.width * scale} × ${viewport.height * scale}, ${fps} fps, ${mb.toFixed(1)} MB)`);
if (mb > MAX_MB) console.warn(`Warning: ${mb.toFixed(1)} MB is over ${MAX_MB} MB. Shorten the timings or raise -crf in this script.`);
