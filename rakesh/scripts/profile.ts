import assert from 'node:assert/strict';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {chromium} from 'playwright';
import {preview} from 'vite';
import type {GardenWorld} from '../src/three/world.ts';

const server = await preview({preview: {host: '127.0.0.1', port: 0, strictPort: true}});
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
const results: Record<string, unknown> = {};
try {
  const names = await readdir('dist/assets');
  const scene = await readFile(`dist/assets/${names.find((name) => /^world-.+\.js$/.test(name))}`);
  results.bundle = {bytes: scene.length, gzipBytes: gzipSync(scene).length};
  assert.ok(gzipSync(scene).length < 250_000);
  for (const tier of ['low', 'mid', 'high']) {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await page.addInitScript('window.__name = (value) => value;');
    const client = await page.context().newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate', {rate: 4});
    await client.send('Performance.enable');
    await page.goto(`${url}?test&q=${tier}#welcome`);
    const failed: string[] = [];
    page.on('pageerror', (error) => failed.push(error.message));
    const rows = [];
    for (const [index, name] of ['welcome', 'family', 'event', 'closing'].entries()) {
      await page.waitForFunction(() => '__world' in window);
      await page.evaluate((index) => (window as unknown as {__world: GardenWorld}).__world.follow(index + 1, true), index);
      const measured = await page.evaluate(() => new Promise<{fps: number; calls: number; triangles: number; cradleTriangles: number; tier: string}>((resolve) => {
        const world = (window as unknown as {__world: GardenWorld}).__world;
        const start = performance.now();
        let frames = 0, calls = 0, triangles = 0;
        function sample(timestamp: number) {
          frames++;
          const frame = world.info();
          calls = Math.max(calls, frame.calls);
          triangles = Math.max(triangles, frame.triangles);
          if (timestamp - start >= 3000) {
            resolve({fps: Math.round(frames * 1000 / (timestamp - start)), calls, triangles, cradleTriangles: frame.cradleTriangles, tier: frame.tier});
          } else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }));
      const {metrics} = await client.send('Performance.getMetrics');
      rows.push({name, ...measured, heapMB: Number(((metrics.find(({name}) => name === 'JSHeapUsedSize')?.value ?? 0) / 1024 ** 2).toFixed(1))});
    }
    assert.deepEqual(failed, []);
    await page.close();
    results[tier] = rows;
  }
  await mkdir('qa', {recursive: true});
  await writeFile('qa/performance.json', `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
  for (const tier of ['low', 'mid', 'high']) {
    for (const frame of results[tier] as {tier: string; calls: number; triangles: number; cradleTriangles: number}[]) {
      assert.equal(frame.tier, tier);
      assert.ok(frame.calls < 80 && frame.triangles < 150_000 && frame.cradleTriangles < 25_000, JSON.stringify(frame));
    }
  }
} finally {
  await browser.close();
  await new Promise<void>((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
}
