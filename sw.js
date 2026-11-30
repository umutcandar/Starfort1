const CACHE_NAME = "starfort-v18";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=12",
  "./city-map.css?v=9",
  "./city-hud.css?v=10",
  "./city-dock.css?v=9",
  "./app.mjs?v=14",
  "./engine.mjs?v=10",
  "./data.mjs",
  "./data.mjs?v=10",
  "./audio.mjs",
  "./cutout.mjs",
  "./sprite-bounds.mjs",
  "./city-stage.mjs?v=9",
  "./battle-stage.mjs",
  "./battle-layout.mjs",
  "./battle-motion.mjs",
  "./battle-art.mjs",
  "./battle-icons.mjs",
  "./vendor/pixi.min.mjs",
  "./vendor/gsap.mjs",
  "./manifest.json",
  "./assets/city-ref/chat-button.webp",
  "./assets/city-ref/dock-icons.webp",
  "./assets/city-ref/dock-strip.webp",
  "./assets/city-ref/hud-hero.webp",
  "./assets/city-ref/hud-production.webp",
  "./assets/city-ref/hud-rail.webp",
  "./assets/city-ref/hud-resources.webp",
  "./assets/city-ref/hud-tools.webp",
  "./assets/city-ref/map-city.webp",
  "./assets/city-ref/map-up.webp",
  "./assets/city-ref/map-surround.webp",
  "./assets/city-ref/map-plate-academy.webp",
  "./assets/city-ref/map-plate-barracks.webp",
  "./assets/city-ref/map-plate-farm.webp",
  "./assets/city-ref/map-plate-forge.webp",
  "./assets/city-ref/map-plate-gate.webp",
  "./assets/city-ref/map-plate-keep.webp",
  "./assets/city-ref/map-plate-shop.webp",
  "./assets/city-ref/map-plate-treasury.webp",
  "./assets/city-ref/panel-quests.webp",
  "./assets/city-ref/quest-currencies.webp",
  "./assets/city-ref/season-banner.webp",
  "./assets/arena-boss.jpg",
  "./assets/bld-academy.jpg",
  "./assets/bld-forge.jpg",
  "./assets/bld-keep.jpg",
  "./assets/hero-archer.jpg",
  "./assets/hero-knight.jpg",
  "./assets/hero-mage.jpg",
  "./assets/akimci.webp",
  "./assets/delta.webp",
  "./assets/emblem.svg",
  "./assets/floodgate.webp",
  "./assets/guard.webp",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/item-amberpendant.webp",
  "./assets/item-bellring.webp",
  "./assets/item-bridgehelm.webp",
  "./assets/item-echocharm.webp",
  "./assets/item-embercharm.webp",
  "./assets/item-rivets.webp",
  "./assets/item-rootvest.webp",
  "./assets/item-starmark.webp",
  "./assets/item-steelbadge.webp",
  "./assets/item-trailboots.webp",
  "./assets/item-watchseal.webp",
  "./assets/kalkanli.webp",
  "./assets/sapanci.webp",
  "./assets/sluice.webp",
  "./assets/spillway.webp",
  "./assets/sprite-akimci.webp",
  "./assets/sprite-clayshell.webp",
  "./assets/sprite-crab.webp",
  "./assets/sprite-guard.webp",
  "./assets/sprite-kalkanli.webp",
  "./assets/sprite-reedcreature.webp",
  "./assets/sprite-sapanci.webp",
  "./assets/sprite-shellbeast.webp",
  "./assets/sprite-smuggler.webp",
  "./assets/willow.webp",
];

const IS_LOCAL = ["127.0.0.1", "localhost"].includes(self.location.hostname);

self.addEventListener("install", (event) => {
  if (IS_LOCAL) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("starfort-") && (IS_LOCAL || k !== CACHE_NAME)).map((k) => caches.delete(k))))
      .then(() => (IS_LOCAL ? self.registration.unregister() : undefined))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (IS_LOCAL || event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request)),
  );
});
