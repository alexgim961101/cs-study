// 오프라인 캐시 서비스 워커입니다.
// 온라인이면 항상 새 내용을 받아 캐시를 갱신하고, 응답이 늦거나 신호가 끊기면 저장해 둔 내용을 보여 줍니다.
// 네트워크를 먼저 쓰므로 노트와 문제를 고쳐도 VERSION을 올릴 필요가 없습니다. 캐시 구조를 바꿀 때만 올립니다.
"use strict";

const VERSION = "v1";
const SCOPE_PATH = new URL(self.registration.scope).pathname;
// 같은 계정의 Pages는 origin이 같아서 Cache Storage를 공유합니다. repo별로 캐시 이름을 나눕니다.
const PREFIX = `cs-study:${SCOPE_PATH}:`;
const CACHE = PREFIX + VERSION;
const NETWORK_TIMEOUT_MS = 3000;
const WARM_CONCURRENCY = 6;
const WARM_LIMIT = 2000;
const WARM_INTERVAL_MS = 12 * 60 * 60 * 1000;
// 마지막으로 미리 받은 시각을 캐시 안에 저장합니다. 첫 화면은 열 때마다 요청을 보내므로, 여기서 받는 횟수를 줄입니다.
const WARM_STAMP = new URL("__warm-at", self.registration.scope).href;

const SHELL = [
  "./",
  "index.html",
  "note.html",
  "quiz.html",
  "manifest.webmanifest",
  "assets/style.css",
  "assets/core.js",
  "assets/study.js",
  "assets/home.js",
  "assets/note.js",
  "assets/quiz.js",
  "assets/pwa.js",
  "assets/vendor/marked.umd.js",
  "assets/sim.js",
  "assets/sim.css",
  "data/chapters.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // 파일 하나가 실패해도 설치는 끝냅니다. 빠진 파일은 처음 열 때 캐시됩니다.
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "warm" && Array.isArray(data.urls)) event.waitUntil(warm(data.urls));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(req));
});

// 화면 HTML은 쿼리(?ch=...)와 관계없이 같은 파일이므로 쿼리를 뗀 주소로 저장합니다.
function pageKey(url) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  return u.href;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const isPage = req.mode === "navigate";
  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(isPage ? pageKey(req.url) : req, res.clone());
    return res;
  });
  const cached = await cache.match(isPage ? pageKey(req.url) : req);
  if (!cached) return network;
  network.catch(() => null);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NETWORK_TIMEOUT_MS));
  try {
    const res = await Promise.race([network, timeout]);
    return res && res.ok ? res : cached;
  } catch (e) {
    return cached;
  }
}

async function warm(urls) {
  const cache = await caches.open(CACHE);
  const stamp = await cache.match(WARM_STAMP);
  const last = stamp ? Number(await stamp.text()) : 0;
  if (Date.now() - last < WARM_INTERVAL_MS) return;
  // 받는 도중에 첫 화면을 다시 열어도 한 번만 받도록 시각을 먼저 저장합니다.
  await cache.put(WARM_STAMP, new Response(String(Date.now())));
  const targets = [];
  urls.slice(0, WARM_LIMIT).forEach((raw) => {
    try {
      const u = new URL(raw, self.registration.scope);
      if (u.origin === self.location.origin) targets.push(u.href);
    } catch (e) {
      // 잘못된 주소는 건너뜁니다.
    }
  });
  const seen = new Set(targets);
  let next = 0;
  async function worker() {
    while (next < targets.length) {
      const url = targets[next];
      next += 1;
      try {
        const res = await fetch(url, { cache: "no-cache" });
        if (!res.ok) continue;
        // 노트 그림도 오프라인에서 보이도록, md가 가리키는 장 폴더의 SVG를 목록 뒤에 더합니다.
        if (url.endsWith(".md")) {
          const text = await res.clone().text();
          for (const m of text.matchAll(/\]\((images\/[A-Za-z0-9-]+\.svg)\)/g)) {
            const img = new URL(m[1], url).href;
            if (!seen.has(img) && targets.length < WARM_LIMIT) {
              seen.add(img);
              targets.push(img);
            }
          }
        }
        await cache.put(url, res);
      } catch (e) {
        // 실패한 파일은 다음 방문 때 다시 받습니다.
      }
    }
  }
  await Promise.all(Array.from({ length: WARM_CONCURRENCY }, worker));
}
