// Puts an invitation's current song into its existing video, without re-recording the video.
// The video picture is copied as it is; only the sound track changes (a few seconds of work).
//
//   node scripts/remux-audio.mjs <folder>
//
// Reads the folder's song and timing from <folder>/invite.settings.json and the video's file and
// audio delay from invites.json. Used by .github/workflows/video-song.yml after an Admin deploy.
// Needs ffmpeg and ffprobe on the PATH.
import {execFileSync} from 'node:child_process';
import {readFileSync, renameSync, rmSync} from 'node:fs';

const folder = process.argv[2] ?? '';
if (!/^[a-z0-9-]{1,40}$/.test(folder)) throw new Error('Usage: node scripts/remux-audio.mjs <folder>');

const registry = JSON.parse(readFileSync('invites.json', 'utf8'));
const inv = registry.invites.find((i) => i.folder === folder);
if (!inv?.video) throw new Error(`${folder} has no video in invites.json.`);

const settings = JSON.parse(readFileSync(`${folder}/invite.settings.json`, 'utf8'));
const music = settings.music;
const input = `${folder}/${inv.video.file}`;
const output = input.replace(/\.mp4$/, '.remux.mp4');
const delayMs = inv.video.audioDelayMs ?? 0;

const duration = Number(
  execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]).toString().trim(),
);
if (!Number.isFinite(duration) || duration <= 0) throw new Error(`Could not read the length of ${input}.`);

const args = ['-hide_banner', '-loglevel', 'error', '-y', '-i', input];
let cutSong = '';
if (music.enabled) {
  // Same audio chain as rakesh/scripts/record.ts: delay to the cover opening, volume, fade in, fade out.
  const audio = [];
  if (delayMs) audio.push(`adelay=${delayMs}:all=1`);
  audio.push(`volume=${music.volume}`);
  if (music.fadeInSec) audio.push(`afade=t=in:st=${delayMs / 1000}:d=${music.fadeInSec}`);
  audio.push(`afade=t=out:st=${Math.max(0, duration - 0.8)}:d=0.8`);
  const song = `${folder}/public/${music.file}`;
  if (music.loop && music.startAtSec > 0) {
    // Repeats start at the cut point too, like the site: cut the song first, then loop the cut copy.
    cutSong = output.replace(/\.remux\.mp4$/, '.song.wav');
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(music.startAtSec), '-i', song, cutSong]);
    args.push('-stream_loop', '-1', '-i', cutSong);
  } else {
    if (music.loop) args.push('-stream_loop', '-1');
    args.push('-ss', String(music.startAtSec), '-i', song);
  }
  args.push('-map', '0:v:0', '-map', '1:a:0', '-af', audio.join(','), '-c:a', 'aac', '-b:a', '128k');
} else {
  args.push('-map', '0:v:0', '-an'); // music turned off: the video is silent
}
args.push('-t', String(duration), '-c:v', 'copy', '-movflags', '+faststart', output);

try {
  execFileSync('ffmpeg', args, {stdio: 'inherit'});
} finally {
  if (cutSong) rmSync(cutSong, {force: true});
}
renameSync(output, input);
console.log(`Replaced the song in ${input} (${music.enabled ? `${music.title}, volume ${music.volume}` : 'music off'}).`);
