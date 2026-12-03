import {captureWithBrowser} from './capture-browser.ts';

await captureWithBrowser({width: 1200, height: 630}, 1, async (page, url) => {
  await page.goto(`${url}?og&q=high`);
  await page.waitForSelector('body[data-poster-ready="webgl"] #world');
  await page.screenshot({path: 'public/og-image.png', animations: 'disabled'});
});
console.log('Wrote public/og-image.png (1200 × 630)');
