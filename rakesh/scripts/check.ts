import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium, type Page} from 'playwright';
import {preview} from 'vite';
import {C} from '../src/invite.config.ts';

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
  await page.screenshot({path: `qa/${name}.png`});
}

try {
  for (const viewport of phones) {
    const page = await browser.newPage({viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${url}?nowebgl`);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await checkLayout(page, '.cover');
    await page.getByRole('button', {name: 'Tap to open'}).tap();
    await atChapter(page, 'welcome');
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
  await mobile.getByRole('button', {name: 'Tap to open'}).tap();
  await atChapter(mobile, 'welcome');
  await screenshot(mobile, '390-3d');
  const touch = await mobile.context().newCDPSession(mobile);
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 62, y: 756}]});
  for (let y = 696; y >= 96; y -= 60) {
    await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 62, y}]});
  }
  await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  await atChapter(mobile, 'family');
  await screenshot(mobile, '390-family-3d');
  await mobile.locator('.chapter-nav').getByRole('link', {name: 'Event details'}).tap();
  await atChapter(mobile, 'event');
  await screenshot(mobile, '390-event-3d');
  await mobile.locator('.chapter-nav').getByRole('link', {name: 'Closing message'}).tap();
  await atChapter(mobile, 'closing');
  await screenshot(mobile, '390-closing-3d');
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
  console.log('Passed direct event link with WebGL blocked');
} finally {
  await browser.close();
  await new Promise<void>((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
}
