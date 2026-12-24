// Service worker do Jogos do Dia.
// Deixa o painel e os jogos da casa instaláveis e funcionando offline (sempre tenta a versão mais nova primeiro).
const CACHE = "jogos-do-dia-v515";
const FONTES = "fontes-externas-v1";   // não é apagado a cada versão
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./apple-touch-icon-minimal.png"];
// Tudo o que os jogos da casa precisam para funcionar sem internet: páginas, scripts comuns,
// ícones e os desafios (do dia e do jogo livre). Guardado já na instalação, sem esperar o
// jogo ser aberto; se algum arquivo falhar, os outros continuam.
const COMUM = ["cabecalho.css", "cabecalho.js", "catalogo.js", "celebra.js", "dica.js", "minimal.css", "proximo.js", "recorde.js", "tema.js", "teclado.js", "fontes/IBMPlexMono-Regular.ttf", "fontes/IBMPlexMono-Bold.ttf", "fontes/doto-dois-pontos.ttf"].map(f => "./comum/" + f);
const LOGICA = ["eclipse", "novelo", "mondrian", "cortado"];
const JOGOS = [
  ...LOGICA.flatMap(j => [`./${j}/`, `./${j}/index.html`, `./${j}/desafios.json`, `./${j}/livre.json`]),
  "./novelo/motor.mjs", "./mondrian/motor.mjs", "./cortado/motor.mjs",
  "./5pila/", "./5pila/index.html", "./sanduba/", "./sanduba/index.html",
  "./eclipse/icon-claro.png", "./eclipse/icon-escuro.png", "./5pila/icon-claro.png", "./5pila/icon-escuro.png",
  "./sanduba/icon-claro.png", "./sanduba/icon-escuro.png", "./novelo/icon.png", "./novelo/icon-escuro.png",
  "./mondrian/icon.png", "./mondrian/icon-escuro.png", "./cortado/icon.png", "./cortado/icon-escuro.png",
  "./brigadeiro/", "./brigadeiro/index.html", "./brigadeiro/desafios.json", "./brigadeiro/motor.mjs", "./brigadeiro/icon.png", "./brigadeiro/icon-escuro.png",
  "./cruzadinha/", "./cruzadinha/index.html", "./cruzadinha/desafios.json", "./cruzadinha/icon.png", "./cruzadinha/icon-escuro.png",
  "./geranio/", "./geranio/index.html", "./geranio/desafios.json", "./geranio/palavras.txt", "./geranio/icon.png", "./geranio/icon-escuro.png",
  "./almanaque/", "./almanaque/index.html", "./almanaque/desafios.json", "./almanaque/pistas.json", "./almanaque/icon.png", "./almanaque/icon-escuro.png",
  "./cofre/", "./cofre/index.html", "./cofre/desafios.json", "./cofre/livre.json", "./cofre/motor.mjs", "./cofre/icon.png", "./cofre/icon-escuro.png",
  "./cordel/", "./cordel/index.html", "./cordel/desafios.json", "./cordel/palavras.txt", "./cordel/icon.png", "./cordel/icon-escuro.png",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(FILES);
    await Promise.all([...COMUM, ...JOGOS].map(u => c.add(new Request(u, { cache: "no-cache" })).catch(() => {})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONTES).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Doto (Google Fonts, modo minimalista): guardada no aparelho na 1ª vez, para abrir sem rede e sem trocar de fonte depois
  if (e.request.method === "GET" && /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(FONTES).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok || res.type === "opaque") c.put(e.request, res.clone());
      return res;
    }))));
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    // "no-cache": sempre confere com o servidor se há versão nova (ignora o cache de 10 min do GitHub Pages)
    fetch(e.request, { cache: "no-cache" })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
