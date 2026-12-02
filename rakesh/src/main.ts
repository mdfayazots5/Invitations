import './styles.css';
import {C, TEST_MODE} from './invite.config';
import {glideTo, holdOf, OPENING, SETTINGS} from './settings';
import type {GardenWorld} from './three/world';
import {prepareReveal} from './reveal';
import {createMusic} from './music';
import type {VideoCapture} from './capture';

const art = `${import.meta.env.BASE_URL}art/`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const app = document.querySelector<HTMLElement>('#app')!;
const {event} = C;
const params = new URLSearchParams(location.search);
const testing = TEST_MODE && (params.has('test') || params.has('autotest'));
const video = params.has('video');
const poster = params.has('og');
document.body.classList.toggle('video', video);
document.body.classList.toggle('og', poster);
const flourish = `<span class="flourish" aria-hidden="true">❦</span>`;
const artBay = () => `<div class="art-bay" aria-hidden="true"><div class="art-halo"></div><img class="cradle-art" src="${art}cradle.webp" alt="" width="900" height="650"></div>`;
const date = `<time datetime="${event.iso}"><span>${event.day}</span><strong>${event.date}</strong><span>${event.time}</span></time>`;
const next = (target: string, label: string) => `<a class="button liquid" href="#${target}">${label}</a>`;

app.innerHTML = `
  <canvas id="world" aria-hidden="true"></canvas>
  <header class="invite-nav" aria-label="Invitation navigation" inert>
    <a href="#event" class="details-link liquid">Event details</a>
  </header>
  <main class="chapters" aria-label="Naming ceremony invitation" tabindex="-1" data-autotest-scroller inert>
    <section class="chapter welcome" id="welcome" aria-labelledby="welcome-title">
      <div class="chapter-copy">
        ${flourish}
        <h1 id="welcome-title" class="script">${C.occasion}</h1>
        <p class="eyebrow">${C.child}</p>
        <div class="chapter-action">${next('family', 'Read the invitation')}</div>
      </div>
      ${artBay()}
    </section>
    <section class="chapter family" id="family" aria-labelledby="family-title">
      <div class="chapter-copy">
        <p class="eyebrow">With the blessings of</p>
        <p class="blessing">${C.blessing}</p>
        ${flourish}
        <h2 id="family-title">${C.hosts}</h2>
        <p class="invite-line">${C.invitation}</p>
        <p class="script family-occasion">${C.occasion}</p>
        <p class="eyebrow">${C.child}</p>
        <div class="chapter-action">${next('event', 'See event details')}</div>
      </div>
      ${artBay()}
    </section>
    <section class="chapter event" id="event" aria-labelledby="event-title" tabindex="-1">
      <div class="chapter-copy">
        ${flourish}
        <h2 class="script" id="event-title">Join us</h2>
        ${date}
        <p class="venue"><strong>${event.village}</strong><span>${event.address}</span></p>
        <div class="chapter-action">${next('closing', 'Closing message')}</div>
      </div>
      ${artBay()}
    </section>
    <section class="chapter closing" id="closing" aria-labelledby="closing-title">
      <div class="chapter-copy">
        ${flourish}
        <h2 class="script" id="closing-title">With love</h2>
        <p class="closing-line">${C.closing}</p>
        <p class="eyebrow">${C.hosts}</p>
        <div class="chapter-action">${next('memories', 'Blessings from our family')}</div>
      </div>
      ${artBay()}
    </section>
    <section class="chapter memories" id="memories" aria-labelledby="memories-title" tabindex="-1">
      <div class="chapter-copy">
        ${flourish}
        <h2 class="script" id="memories-title">Blessings from our family</h2>
        <video class="family-video" src="${import.meta.env.BASE_URL}welcome-video.mp4" controls playsinline preload="metadata" aria-label="A welcome from the grandparents"></video>
        <video class="family-video family-video-second" src="${import.meta.env.BASE_URL}family-video.mp4" controls playsinline preload="metadata" aria-label="A video blessing from our family"></video>
        <div class="chapter-action"><button class="button liquid" type="button" data-replay>View again</button></div>
      </div>
      ${artBay()}
    </section>
  </main>
  <nav class="chapter-nav liquid" aria-label="Invitation sections" inert>
    <a href="#welcome" aria-label="Cradle reveal"></a>
    <a href="#family" aria-label="Family invitation"></a>
    <a href="#event" aria-label="Event details"></a>
    <a href="#closing" aria-label="Closing message"></a>
    <a href="#memories" aria-label="Family video"></a>
  </nav>
  <section class="cover" aria-labelledby="cover-title">
    <div class="cover-copy">
      ${flourish}
      <p class="eyebrow">${C.hosts}</p>
      <h1 class="script" id="cover-title">${C.occasion}</h1>
      <p class="cover-child">${C.child}</p>
      <div class="cover-rule" aria-hidden="true"></div>
      <p class="cover-date">${event.date} <span aria-hidden="true">·</span> ${event.time}</p>
      <div class="cover-actions">
        <button class="button liquid" type="button" data-open>Tap to open</button>
        <a class="details-link liquid" href="#event">Event details</a>
      </div>
    </div>
    ${artBay()}
  </section>
  <img class="flowers flowers-top" src="${art}flowers.webp" alt="" aria-hidden="true">
  <img class="flowers flowers-bottom" src="${art}flowers.webp" alt="" aria-hidden="true">
`;

const nav = app.querySelector<HTMLElement>('.invite-nav')!;
const cover = app.querySelector<HTMLElement>('.cover')!;
const chapters = app.querySelector<HTMLElement>('.chapters')!;
const pages = Array.from(chapters.querySelectorAll<HTMLElement>('.chapter'));
const chapterCopy = pages.map((page) => page.querySelector<HTMLElement>('.chapter-copy')!);
const coverCopy = cover.querySelector<HTMLElement>('.cover-copy')!;
const chapterNav = app.querySelector<HTMLElement>('.chapter-nav')!;
const chapterLinks = Array.from(chapterNav.querySelectorAll('a'));
const canvas = app.querySelector<HTMLCanvasElement>('#world')!;
const music = createMusic(app, SETTINGS.music.enabled && !video && !poster);
let active = 0;
let timer = 0;
let scrollFrame = 0;
let glideFrame = 0;
let opened = false;
let autoplay = SETTINGS.autoAdvance && !reduced.matches;
let world: GardenWorld | undefined;
let curtainUntil = 0;
let revealAfter = 0;
let drag: {x: number; y: number; top: number; page: number; time: number; touch: boolean; moved: boolean} | undefined;
let suppressClickUntil = 0;

[coverCopy, ...chapterCopy].forEach(prepareReveal);
coverCopy.classList.add('is-shown');

function syncSwipeMode() {
  const fillsScreen = pages.every((page) => page.offsetHeight <= chapters.clientHeight + 2);
  chapters.classList.toggle('swipe-ready', document.body.classList.contains('world-ready') && fillsScreen);
}

const layout = new ResizeObserver(syncSwipeMode);
layout.observe(chapters);
pages.forEach((page) => layout.observe(page));

if (!params.has('nowebgl')) {
  void import('./three/world')
    .then(({createWorld}) => createWorld(canvas, reduced, (ready) => {
      const scrollerTop = chapters.scrollTop;
      const wasAtChapter = Math.abs(scrollerTop - pages[active].offsetTop) < 2;
      document.body.classList.toggle('world-ready', ready);
      if (wasAtChapter) chapters.scrollTop = pages[active].offsetTop;
      syncSwipeMode();
    }))
    .then((value) => {
      world = value;
      if (testing) Object.assign(window, {__world: world});
      if (video || poster) { startRelease(value); return; }
      if (opened) world.open(window.performance.now() < curtainUntil);
      followWorld(true);
    })
    .catch(() => { canvas.remove(); startRelease(); });
} else {
  canvas.remove();
  startRelease();
}

function startRelease(scene?: GardenWorld) {
  if (poster) {
    if (scene) {
      scene.setClock(() => 0, true);
      scene.open(false);
      scene.follow(1, true);
    }
    document.body.dataset.posterReady = scene ? 'webgl' : 'fallback';
    return;
  }
  if (!video) return;
  void import('./capture').then(({createVideo}) => {
    const capture = createVideo({chapters, cover, coverCopy, pages, copies: chapterCopy, setActive}, scene);
    if (params.has('capture')) {
      Object.assign(window, {__capture: capture satisfies VideoCapture});
      return;
    }
    let start: number | undefined;
    const play = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      capture.frame(elapsed);
      if (elapsed < capture.duration) requestAnimationFrame(play);
    };
    requestAnimationFrame(play);
  });
}

function followWorld(jump = false) {
  if (!world) return;
  if (!opened) {
    world.follow(0, jump);
    return;
  }
  if (curtainUntil) {
    const time = Math.max(0, Math.min(1, (performance.now() - curtainUntil) / (OPENING.duration - OPENING.cameraDelay)));
    world.follow(time < .5 ? 4 * time ** 3 : 1 - (-2 * time + 2) ** 3 / 2, jump);
    return;
  }
  if (reduced.matches) {
    world.follow(active + 1, true);
    return;
  }
  const top = chapters.scrollTop;
  const next = pages.findIndex((page) => page.offsetTop > top);
  if (next <= 0) {
    world.follow(next === 0 ? 1 : pages.length, jump);
    return;
  }
  const previousTop = pages[next - 1].offsetTop;
  const span = pages[next].offsetTop - previousTop;
  world.follow(next + (top - previousTop) / Math.max(1, span), jump);
}

function schedule(initial = false) {
  window.clearTimeout(timer);
  if (autoplay && active < pages.length - 1) {
    const delay = holdOf(pages[active].id) + (initial ? SETTINGS.startDelayMs : 0);
    timer = window.setTimeout(() => goTo(active + 1, false), delay);
  }
}

function manual() {
  autoplay = false;
  window.clearTimeout(timer);
  if (glideFrame) {
    cancelAnimationFrame(glideFrame);
    glideFrame = 0;
    chapters.classList.remove('gliding');
  }
}

function setActive(index: number) {
  active = index;
  chapterCopy.forEach((copy, page) => copy.classList.toggle('is-shown', page === index && performance.now() >= revealAfter));
  chapterLinks.forEach((link, page) => {
    if (page === index) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
}

function goTo(index: number, focus: boolean, instant = reduced.matches) {
  const page = pages[index];
  const destination = page.offsetTop;
  window.clearTimeout(timer);
  cancelAnimationFrame(glideFrame);
  const finish = () => {
    glideFrame = 0;
    chapters.classList.remove('gliding');
    setActive(index);
    followWorld(instant);
    if (focus) {
      const heading = page.querySelector<HTMLElement>('h1, h2')!;
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    }
    schedule();
  };
  if (instant || Math.abs(chapters.scrollTop - destination) < 2) {
    chapters.scrollTo({top: destination, behavior: 'instant'});
    finish();
    return;
  }
  chapters.classList.add('gliding');
  const from = chapters.scrollTop;
  const start = performance.now();
  const duration = glideTo(page.id);
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    chapters.scrollTop = from + (destination - from) * ease;
    followWorld();
    if (t < 1) glideFrame = requestAnimationFrame(step);
    else finish();
  };
  glideFrame = requestAnimationFrame(step);
}

function open(index: number, withAnimation: boolean) {
  if (opened) return;
  const animate = withAnimation && !reduced.matches;
  opened = true;
  curtainUntil = animate ? performance.now() + OPENING.cameraDelay : 0;
  revealAfter = animate ? performance.now() + OPENING.revealDelay : 0;
  cover.inert = true;
  chapters.inert = false;
  nav.inert = false;
  chapterNav.inert = false;
  music.show();
  world?.open(animate);
  goTo(index, true, true);
  schedule(true);
  cover.classList.add(animate ? 'opening' : 'dismissed');
  if (animate) {
    const travel = () => {
      if (!curtainUntil) return;
      followWorld();
      requestAnimationFrame(travel);
    };
    requestAnimationFrame(travel);
    window.setTimeout(() => { revealAfter = 0; setActive(active); }, OPENING.revealDelay);
    window.setTimeout(() => {
      curtainUntil = 0;
      cover.classList.add('dismissed');
      followWorld();
    }, OPENING.duration);
  }
}

const openButton = app.querySelector<HTMLButtonElement>('[data-open]')!;
openButton.addEventListener('click', () => {
  open(0, true);
  music.start();
});
if (testing) {
  void import('../../shared/autotest').then(({mountTester}) => mountTester({site: 'rakesh', commit: __COMMIT__, enter: () => openButton.click()}));
}
app.querySelector('[data-replay]')!.addEventListener('click', () => {
  autoplay = SETTINGS.autoAdvance && !reduced.matches;
  history.replaceState(null, '', '#welcome');
  goTo(0, true);
});

function followHash() {
  const index = pages.findIndex((page) => `#${page.id}` === location.hash);
  if (index < 0) return;
  manual();
  if (opened) goTo(index, true);
  else open(index, false);
}

function followLink(link: HTMLAnchorElement) {
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  followHash();
}

let dotTap: {link: HTMLAnchorElement; x: number; y: number} | undefined;
let lastDotTap: {link: HTMLAnchorElement; time: number} | undefined;
chapterNav.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || !e.isPrimary) return;
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a');
  if (link) dotTap = {link, x: e.clientX, y: e.clientY};
});
chapterNav.addEventListener('pointercancel', () => { dotTap = undefined; });
chapterNav.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'touch' || !e.isPrimary) return;
  const tap = dotTap;
  dotTap = undefined;
  if (!tap || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) return;
  lastDotTap = {link: tap.link, time: performance.now()};
  followLink(tap.link);
});

app.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  if (e.detail > 0 && lastDotTap?.link === link && performance.now() - lastDotTap.time < 400) return;
  followLink(link);
});
if (!video && !poster) {
  window.addEventListener('hashchange', followHash);
  followHash();
}

chapters.addEventListener('scroll', () => {
  if (video || poster) return;
  if (!reduced.matches) followWorld();
  if (glideFrame || drag?.moved) return;
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(() => {
    const nearest = pages.reduce((best, page, index) =>
      Math.abs(page.offsetTop - chapters.scrollTop) < Math.abs(pages[best].offsetTop - chapters.scrollTop) ? index : best, 0);
    if (active !== nearest) {
      setActive(nearest);
      if (reduced.matches) followWorld(true);
    }
  });
}, {passive: true});

for (const type of ['pointerdown', 'wheel', 'keydown'] as const) {
  chapters.addEventListener(type, manual, {passive: true});
}

chapters.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  drag = {
    x: e.clientX, y: e.clientY, top: chapters.scrollTop, page: active, time: performance.now(),
    touch: e.pointerType === 'touch' && chapters.classList.contains('swipe-ready'), moved: false,
  };
});
chapters.addEventListener('pointermove', (e) => {
  if (!drag?.touch || !e.isPrimary) return;
  const deltaY = drag.y - e.clientY;
  if (!drag.moved && Math.abs(deltaY) <= Math.max(9, Math.abs(drag.x - e.clientX))) return;
  drag.moved = true;
  chapters.classList.add('gliding');
  const start = pages[Math.max(0, drag.page - 1)].offsetTop;
  const end = pages[Math.min(pages.length - 1, drag.page + 1)].offsetTop;
  chapters.scrollTop = Math.max(start, Math.min(end, drag.top + deltaY));
});
chapters.addEventListener('pointercancel', (e) => {
  if (!e.isPrimary) return;
  const cancelled = drag;
  drag = undefined;
  if (cancelled?.moved) goTo(cancelled.page, false);
});
chapters.addEventListener('pointerup', (e) => {
  if (!e.isPrimary) return;
  const start = drag;
  drag = undefined;
  if (start?.moved) {
    const distance = start.y - e.clientY;
    const direction = Math.abs(distance) >= 38 ? Math.sign(distance) : 0;
    suppressClickUntil = performance.now() + 280;
    goTo(Math.max(0, Math.min(pages.length - 1, start.page + direction)), false);
    return;
  }
  if (!start || (e.target as HTMLElement).closest('a, button') || active + 1 >= pages.length) return;
  if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10 && performance.now() - start.time < 300) {
    goTo(active + 1, false);
  }
});
chapters.addEventListener('click', (e) => {
  if (performance.now() >= suppressClickUntil || e.detail === 0) return;
  e.preventDefault();
  e.stopPropagation();
}, {capture: true});

reduced.addEventListener('change', () => {
  if (reduced.matches) manual();
});
