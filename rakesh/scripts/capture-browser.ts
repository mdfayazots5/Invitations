import {chromium, type Page} from 'playwright';
import {preview} from 'vite';

export async function captureWithBrowser<T>(viewport: {width: number; height: number}, scale: number, task: (page: Page, url: string) => Promise<T>) {
  const server = await preview({preview: {host: '127.0.0.1', port: 0, strictPort: true}});
  try {
    const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
    try {
      const page = await browser.newPage({viewport, deviceScaleFactor: scale});
      return await task(page, server.resolvedUrls!.local[0]);
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
  }
}
