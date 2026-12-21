// Service worker: network-first with cache fallback, so the trainer keeps working offline
// and always picks up the newest deploy when online. VERSION is rewritten by tools/build.py.
const VERSION = 'a5e356523f';
const CACHE = 'mark201-' + VERSION;
const CORE = ['./', './index.html', './favicon.svg', './app/css/tokens.css', './app/css/base.css', './app/css/components.css', './app/css/scenes.css', './app/css/modes.css', './app/audio.js', './app/scenes.js', './app/icons.js', './app/cutscene.js', './app/battle.js', './app/commanders.js', './app/scene-director.js', './app/geo.js', './app/geo/med.json', './app/maplabels.js', './app/cosmetic.js', './app/wartable.js', './app/vignettes.js', './app/legion.js', './app/shop.js', './app/visuals.js', './app/map.js', './app/views/lesson.js', './app/main.js', './app/config.js', './app/flags.js', './app/version.js', './app/sync.js', './app/account.js', './app/courses/index.js', './app/courses/mark201/pack.js', './app/courses/mark201/data.js', './app/engine.js', './app/store.js', './app/ui.js', './app/achievements.js',
  './app/css/dash.css', './app/css/surfaces.css', './app/css/v3/tokens.css', './app/css/v3/materials.css', './app/css/v3/atrium.css', './app/css/v3/course.css', './app/css/v3/components.css', './app/css/v3/places.css', './app/css/v3/motion.css', './app/cast.js', './app/ceremony.js', './app/audio/coin.mp3', './app/audio/coins.mp3', './app/audio/rustle.mp3', './app/audio/seal.mp3', './app/audio/gate.mp3', './app/audio/pila.mp3', './app/audio/knock.mp3', './app/audio/tick.mp3', './app/courses/summary.js', './app/transitions.js', './app/views/places.js', './app/fonts/fonts.css', './app/look.js', './app/art.js', './app/art/manifest.js', './app/hud.js', './app/ranks.js', './app/economy.js', './app/catalogue.js', './app/avatar.js', './app/insignia.js', './app/skins.js', './app/wallet.js', './app/laurels.js', './app/market.js', './app/purse.js', './app/earn.js', './app/rankui.js', './app/reform.js', './app/views/mercatus.js', './app/css/v3/ranks.css', './app/css/v3/mercatus.css', './app/css/v3/skins.css', './app/world.js', './app/views/atrium.js', './app/fonts/alegreya-sans-normal-500-latin.woff2', './app/fonts/alegreya-sans-normal-700-latin.woff2', './app/fonts/alegreya-sans-normal-800-latin.woff2', './app/fonts/cinzel-normal-400-900-latin.woff2', './app/fonts/eb-garamond-italic-400-800-latin.woff2', './app/fonts/eb-garamond-normal-400-800-latin.woff2', './app/courses/mark201f/pack.js', './app/courses/mark201f/data.js', './app/courses/fin201/pack.js', './app/courses/fin201/data.js', './app/courses/fin201/scenes.js', './app/courses/fin201/generators.js', './app/courses/fin201/east.js', './app/carry.js', './app/views/parts.js', './app/courses/fin201f/pack.js', './app/courses/fin201f/data.js', './app/courses/fin201f/scenes.js', './app/courses/fin201f/generators.js', './app/courses/fin201f/gen_kit.js', './app/courses/fin201f/gen_part1.js', './app/courses/fin201f/gen_part3.js', './app/views/login.js', './app/views/dash.js', './app/views/home.js', './app/views/campaign.js', './app/views/drill.js', './app/views/exam.js', './app/views/arcade.js', './app/views/learn.js', './app/views/progress.js', './app/views/settings.js', './app/views/runner.js', './app/views/concept.js', './app/views/common.js',
  './app/math.js', './app/vendor/katex/katex.min.css', './app/vendor/katex/katex.min.js', './app/vendor/katex/fonts/KaTeX_AMS-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2', './app/vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2', './app/vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Main-Bold.woff2', './app/vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2', './app/vendor/katex/fonts/KaTeX_Main-Italic.woff2', './app/vendor/katex/fonts/KaTeX_Main-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2', './app/vendor/katex/fonts/KaTeX_Math-Italic.woff2', './app/vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2', './app/vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2', './app/vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Script-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Size1-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Size2-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Size3-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Size4-Regular.woff2', './app/vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, so a new worker always installs the files of its own deploy
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))).catch(() => null)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Same-origin files are revalidated on every load (a cheap 304 when unchanged), so a page never mixes
      // modules from two deploys while the host's ten-minute HTTP cache is still warm.
      let net = req;
      if (sameOrigin) { try { net = new Request(req, { cache: 'no-cache' }); } catch { net = req; } } // a browser that cannot re-wrap a navigation request keeps the plain one
      const res = await fetch(net);
      if (res && res.ok && (sameOrigin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('jsdelivr.net'))) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: sameOrigin });
      if (hit) return hit;
      if (req.mode === 'navigate') { const idx = await cache.match('./index.html'); if (idx) return idx; }
      throw err;
    }
  })());
});
