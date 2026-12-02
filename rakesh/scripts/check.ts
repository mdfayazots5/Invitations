import assert from 'node:assert/strict';
import {mkdir, readFile, stat} from 'node:fs/promises';
import {chromium, type Page} from 'playwright';
import {preview} from 'vite';
import {C} from '../src/invite.config.ts';
import {SETTINGS} from '../src/settings.ts';
import {contrastOf, renderedPixels} from './pixels.ts';
import {checkPlaces} from './places-check.ts';

const registry = JSON.parse(await readFile(new URL('../../invites.json', import.meta.url), 'utf8'));
assert.ok(registry.invites.some((invite: {folder: string; branch: string}) => invite.folder === 'rakesh' && invite.branch === 'Rakesh'));
for (const key of ['scratchDelayMs', 'startDelayMs', 'glideMs', 'defaultHoldMs', 'replayHeroHoldMs'] as const) {
  assert.ok(Number.isFinite(SETTINGS[key]) && SETTINGS[key] >= 0, key);
}
assert.equal(typeof SETTINGS.autoAdvance, 'boolean');
assert.deepEqual(SETTINGS.pages.map(({id}) => id), ['welcome', 'family', 'event', 'closing', 'memories']);
assert.ok(SETTINGS.pages.every(({label, holdMs}) => label && Number.isFinite(holdMs) && holdMs >= 0));
const track = SETTINGS.music;
assert.equal(typeof track.enabled, 'boolean');
assert.equal(typeof track.loop, 'boolean');
assert.ok(track.title && track.file.endsWith('.mp3'));
assert.ok(track.volume >= 0 && track.volume <= 1 && track.fadeInSec >= 0 && track.startAtSec >= 0);
assert.ok((await stat(new URL(`../public/${track.file}`, import.meta.url))).size < 4 * 1024 * 1024);

const phones = [{width: 360, height: 640}, {width: 390, height: 844}, {width: 430, height: 932}];
const server = await preview({preview: {host: '127.0.0.1', port: 0, strictPort: true}});
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
await mkdir('qa', {recursive: true});

async function atChapter(page: Page, id: string) {
  await page.waitForFunction((chapter) => {
    const scroller = document.querySelector<HTMLElement>('.chapters')!;
    const target = document.getElementById(chapter)!;
    return Math.abs(scroller.scrollTop - target.offsetTop) <= 2 &&
      !scroller.classList.contains('gliding') &&
      document.querySelector('.chapter-nav [aria-current]')?.getAttribute('href') === '#' + chapter;
  }, id);
}

async function checkLayout(page: Page, selector: string) {
  const state = await page.locator(selector).evaluate((section) => ({
    width: section.scrollWidth,
    viewportWidth: innerWidth,
    height: section.scrollHeight,
    viewportHeight: innerHeight,
    images: Array.from(section.querySelectorAll('img')).every((image) => image.complete && image.naturalWidth > 0),
  }));
  assert.ok(state.width <= state.viewportWidth, `Horizontal overflow in ${selector}`);
  assert.ok(state.height <= state.viewportHeight + 2, `Vertical overflow in ${selector}`);
  assert.ok(state.images, `Artwork missing in ${selector}`);
}

async function screenshot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.locator('.scene-still').waitFor({state:'detached'});
  await page.screenshot({path: `qa/${name}.png`});
}

const contrast: Record<string, {body: number; large: number}> = {};
async function checkContrast(page: Page, name: string, selector: string) {
  const result = await contrastOf(page, selector);
  contrast[name] = {body: result.body, large: result.large};
  assert.deepEqual(result.violations, [], `${name} contrast`);
}

try {
  for (const viewport of phones) {
    const page = await browser.newPage({viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
    if (viewport.width === 390 && track.enabled) await page.addInitScript(() => {
      const ramp = AudioParam.prototype.exponentialRampToValueAtTime;
      AudioParam.prototype.exponentialRampToValueAtTime = function (value, time) {
        document.documentElement.dataset.audioRamp = String(time);
        return ramp.call(this, value, time);
      };
    });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${url}?nowebgl`);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await checkLayout(page, '.cover');
    await page.getByRole('button', {name: 'Tap to open'}).tap();
    await atChapter(page, 'welcome');
    for (const {id} of SETTINGS.pages) assert.equal(await page.locator(`section#${id}`).count(), 1);
    if (viewport.width === 390 && track.enabled) {
      await page.getByRole('button', {name: C.ui.musicPause}).waitFor();
      assert.ok(Number(await page.locator('html').getAttribute('data-audio-ramp')) >= track.fadeInSec);
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', {configurable: true, value: true});
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.getByRole('button', {name: C.ui.musicPlay}).waitFor();
      await page.evaluate(() => {
        Reflect.deleteProperty(document, 'hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.getByRole('button', {name: C.ui.musicPause}).waitFor();
      await page.getByRole('button', {name: C.ui.musicPause}).click();
      await page.getByRole('button', {name: C.ui.musicPlay}).waitFor();
    }
    await page.getByRole('link', {name: 'Read the invitation'}).tap();
    await atChapter(page, 'family');
    assert.equal(await page.locator('#family-title').textContent(), C.hosts);
    assert.equal(await page.locator('#family .blessing').textContent(), C.blessing);
    await checkLayout(page, '#family');
    await page.locator('.invite-nav').getByRole('link', {name: 'Event details'}).tap();
    await atChapter(page, 'event');
    assert.equal(await page.locator('#event time').getAttribute('datetime'), C.event.iso);
    assert.equal(await page.locator('.venue strong').textContent(), C.event.village);
    await checkLayout(page, '#event');
    await page.locator('#event').getByRole('link', {name: 'Closing message'}).tap();
    await atChapter(page, 'closing');
    await page.getByRole('button', {name: 'View again'}).tap();
    await atChapter(page, 'welcome');
    assert.equal(await page.locator('canvas').count(), 0);
    assert.deepEqual(errors, []);
    console.log(`Passed ${viewport.width}px layout, reduced motion, navigation, and illustrated fallback`);
    await page.close();
  }

  const tester = await browser.newPage({viewport: phones[1]});
  await tester.goto(`${url}?nowebgl&test`);
  await tester.locator('#__autotest-btn').waitFor();
  await tester.close();

  const rhythm = await browser.newPage({viewport: phones[1], hasTouch: true, isMobile: true});
  await rhythm.goto(`${url}?nowebgl#family`);
  await atChapter(rhythm, 'family');
  const sequence = await rhythm.locator('#family .reveal-word').evaluateAll((words) => {
    const frames = words.map((word) => word.getAnimations()[0]);
    const timings = frames.map((animation) => animation.effect!.getTiming());
    const delays = timings.map(({delay}) => delay ?? 0);
    frames.forEach((animation) => {
      animation.pause();
      animation.currentTime = delays[0] + Number(timings[0].duration);
    });
    return {delays, first: getComputedStyle(words[0]).opacity, last: getComputedStyle(words.at(-1)!).opacity};
  });
  assert.ok(sequence.delays.every((delay, i) => i === 0 || delay > sequence.delays[i - 1]));
  assert.ok(sequence.delays.at(-1)! - sequence.delays[0] > 3000);
  assert.equal(sequence.first, '1');
  assert.equal(sequence.last, '0');
  console.log('Passed progressive word reveal across the family invitation');
  await rhythm.close();

  const motion = await browser.newPage({viewport: phones[1], hasTouch: true, isMobile: true});
  const errors: string[] = [];
  motion.on('pageerror', (error) => errors.push(error.message));
  await motion.goto(url);
  await motion.waitForSelector('body.world-ready #world');
  const canvas = await motion.locator('#world').elementHandle();
  assert.ok(canvas);
  assert.deepEqual(await canvas.evaluate((element) => [element.clientWidth, element.clientHeight]), [390, 844]);
  await motion.waitForFunction(() => document.querySelector<HTMLCanvasElement>('#world')?.getContext('webgl2')?.getParameter(0x1f02));
  await motion.getByRole('button', {name: 'Tap to open'}).tap();
  await motion.waitForSelector('.cover.dismissed', {state: 'attached'});
  await atChapter(motion, 'welcome');
  await atChapter(motion, 'family');
  assert.equal(await motion.locator('canvas').count(), 1);
  assert.equal(await canvas.evaluate((element) => element === document.querySelector('#world') && element.parentElement?.id === 'app'), true);
  await motion.locator('.invite-nav').getByRole('link', {name: 'Event details'}).tap();
  await atChapter(motion, 'event');
  assert.deepEqual(errors, []);
  console.log('Passed phone WebGL opening, continuous full-screen canvas, auto-advance, and manual takeover');
  await motion.close();

  const mobile = await browser.newPage({viewport: phones[1], hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
  await mobile.goto(url);
  await mobile.waitForSelector('body.world-ready #world');
  await checkLayout(mobile, '.cover');
  await screenshot(mobile, '390-cover-3d');
  await checkContrast(mobile, 'cover', '.cover');
  await mobile.getByRole('button', {name: 'Tap to open'}).tap();
  await atChapter(mobile, 'welcome');
  await screenshot(mobile, '390-3d');
  await checkContrast(mobile, 'welcome', '#welcome');
  const png = await readFile('qa/390-3d.png');
  const samples = await renderedPixels(mobile, png, [{x: 90, y: 414}, {x: 196, y: 522}, {x: 81, y: 631}, {x: 255, y: 738}]);
  assert.ok(new Set(samples.map((value) => value.join(','))).size >= 3, 'WebGL was not visibly painted');
  const touch = await mobile.context().newCDPSession(mobile);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 62, y: 756}]});
  for (let y = 696; y >= 96; y -= 60) {
    await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 62, y}]});
  }
  await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  await atChapter(mobile, 'family');
  await screenshot(mobile, '390-family-3d');
  await checkContrast(mobile, 'family', '#family');
  await mobile.locator('.chapter-nav').getByRole('link', {name: 'Event details'}).tap();
  await atChapter(mobile, 'event');
  await screenshot(mobile, '390-event-3d');
  await checkContrast(mobile, 'event', '#event');
  await mobile.locator('.chapter-nav').getByRole('link', {name: 'Closing message'}).tap();
  await atChapter(mobile, 'closing');
  await screenshot(mobile, '390-closing-3d');
  await checkContrast(mobile, 'closing', '#closing');
  console.log('Screenshot contrast', Object.entries(contrast).map(([name, value]) => `${name} ${value.body.toFixed(2)}/${value.large.toFixed(2)}`).join(', '));
  console.log('Passed mobile swipe snapping, section dots, and reduced-motion 3D');
  await mobile.close();

  const direct = await browser.newPage({viewport: phones[1], hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
  await direct.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type.startsWith('webgl')) return null;
        return Reflect.apply(getContext, this, [type, ...args]);
      },
    });
  });
  await direct.goto(`${url}#event`);
  await atChapter(direct, 'event');
  assert.equal(await direct.locator('.cover').isVisible(), false);
  await checkLayout(direct, '#event');
  await direct.locator('#world').waitFor({state: 'detached'});
  await mkdir('qa/places',{recursive:true});
  await direct.screenshot({path:'qa/places/390-event-nowebgl.png'});
  await direct.close();
  console.log('Passed direct event link with WebGL blocked');
  await checkPlaces(browser,url);
} finally {
  await browser.close();
  await new Promise<void>((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
}
