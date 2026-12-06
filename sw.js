// Guarda a app no telemóvel para abrir sem internet.
// Ao publicar uma versão nova, mude o número abaixo.
const C = "cabulas-v11";
const F = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  // cache:"reload" vai sempre ao servidor (não usa a cópia antiga guardada pelo browser)
  e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Rede primeiro, sempre com a versão mais recente do servidor (limite de 4 s);
  // sem rede, usa a cópia guardada.
  const slow = new Promise((_, rej) => setTimeout(() => rej(new Error("lento")), 4000));
  const net = fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" });
  e.respondWith(
    Promise.race([net, slow])
      .then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html")))
  );
});
