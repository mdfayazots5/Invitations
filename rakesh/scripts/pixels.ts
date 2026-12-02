import type {Page} from 'playwright';

export async function renderedPixels(page: Page, png: Buffer, probes: {x: number; y: number}[]) {
  return page.evaluate(async ({source, probes}) => {
    const frame = new Image();
    frame.src = source;
    await frame.decode();
    const context = new OffscreenCanvas(frame.width, frame.height).getContext('2d')!;
    context.drawImage(frame, 0, 0);
    return probes.map(({x, y}) => Array.from(context.getImageData(Math.round(x), Math.round(y), 1, 1).data).slice(0, 3));
  }, {source: `data:image/png;base64,${png.toString('base64')}`, probes});
}

const luminance = (rgb: number[]) => rgb.reduce((sum, v, i) => {
  const s = v / 255;
  return sum + [.2126, .7152, .0722][i] * (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4);
}, 0);

export async function contrastOf(page: Page, selector: string) {
  // Sample the text lines of the page copy (text is no longer split into animated words).
  const copy = `${selector} :is(.chapter-copy, .cover-copy)`;
  const points = await page.locator(copy).evaluate((root) => {
    const samples: {x: number; y: number; rgb: number[]; large: boolean; text: string}[] = [];
    const leaves = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, p, time, strong, span'))
      .filter((element) => !element.closest('[aria-hidden="true"]') && element.childElementCount === 0 && (element.textContent ?? '').trim());
    for (const element of leaves) {
      const range = document.createRange();
      range.selectNodeContents(element);
      const style = getComputedStyle(element);
      const size = Number.parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const rgb = style.color.match(/\d+/g)!.slice(0, 3).map(Number);
      const text = (element.textContent ?? '').trim().slice(0, 30);
      for (const {x, y, width, height} of Array.from(range.getClientRects())) {
        if (width < 2 || height < 2) continue;
        for (const fraction of [.3, .54, .73]) samples.push({x: x + width * fraction, y: y + height * .55, rgb, large, text});
      }
    }
    return samples;
  });
  const hidden = await page.addStyleTag({content: `${copy} {visibility: hidden !important}`});
  let png: Buffer;
  try {
    // Give Chromium's compositor a frame with the text hidden before reading the background pixels.
    await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    png = await page.screenshot();
  } finally {
    await hidden.evaluate((node) => node.parentNode?.removeChild(node));
  }
  const backgrounds = await renderedPixels(page, png, points);
  const measured = points.map((point, i) => {
    const foreground = luminance(point.rgb), background = luminance(backgrounds[i]);
    return {...point, contrast: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05)};
  });
  return {
    body: Math.min(...measured.filter((point) => !point.large).map((point) => point.contrast)),
    large: Math.min(...measured.filter((point) => point.large).map((point) => point.contrast)),
    violations: measured.filter((point) => point.contrast < (point.large ? 3 : 4.5)).map(({text, contrast}) => `${text} ${contrast.toFixed(2)}`),
  };
}
