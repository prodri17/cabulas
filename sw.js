// Guarda a app no telemóvel para abrir sem internet.
// Ao publicar uma versão nova, mude o número abaixo.
const C = "cabulas-v2";
const F = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(F)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Rede primeiro (para receber atualizações), com limite de 3 s; sem rede, usa a cópia guardada.
  const slow = new Promise((_, rej) => setTimeout(() => rej(new Error("lento")), 3000));
  e.respondWith(
    Promise.race([fetch(e.request), slow])
      .then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html")))
  );
});
