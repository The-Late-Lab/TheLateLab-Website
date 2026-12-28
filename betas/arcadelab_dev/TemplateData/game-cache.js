// Unity may release a warmed bundle before LoadSceneAsync opens it. Keep hashed
// WebGL responses local to this player. A failed or partial fetch must stay retryable.
(() => {
  if (new URLSearchParams(location.search).has("fresh")) return;
  const root = new URL("StreamingAssets/aa/WebGL/", document.baseURI);
  const menu = document.currentScript?.dataset.menu;
  if (menu) window.arcadePrimeMenu = () => {
    delete window.arcadePrimeMenu;
    getStore().then(cache => {
      if (!cache) return;
      for (const file of menu.split(',')) {
        const url = new URL(file,root);
        if (match(url)) window.fetch(url,{priority:"low"}).then(r=>r.arrayBuffer()).catch(()=>{});
      }
    });
  };
  const request = window.fetch.bind(window);
  const active = new Map();
  const cacheName = "arcadelab-games-v1:" + root.pathname;
  const getStore = async () => {
    try { return await caches.open(cacheName); } catch { return null; }
  };
  let storage;
  function match(input, options) {
    if ((options?.method || input.method || "GET") !== "GET") return;
    const url = new URL(input.url || input, document.baseURI);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
    const name = url.pathname.slice(root.pathname.length);
    if (!/^(?:(?:arcadegame|arcademenu|arcademusic)-[\w.-]+|[a-f0-9]{32}_(?:unitybuiltinassets|monoscripts))_[\da-f]{32}\.bundle$/i.test(name)) return;
    if (new Headers(options?.headers || input.headers).has("Range")) return;
    return url.href;
  }
  async function forgetOlder(cache,key) {
    const stem = key.replace(/[\da-f]{32}\.bundle.*$/i, "");
    for (const previous of await cache.keys()) {
      if (previous.url !== key && previous.url.startsWith(stem)) await cache.delete(previous);
    }
  }
  async function shared(key,input,options) {
    const cache = await (storage ||= getStore());
    const hit = await cache?.match(key).catch(()=>null);
    if (hit) return hit;
    const response = await request(input,options);
    if (response.status === 200 && !/\bno-store\b/i.test(response.headers.get("Cache-Control") || "")) {
      // Start streaming to the engine immediately. Waiters use the stored copy once complete.
      const write = cache?.put(key,response.clone());
      if (write) {
        active.set(key,write.then(()=>cache.match(key)).catch(()=>null));
        write.then(()=>forgetOlder(cache,key)).catch(()=>{}).finally(()=>active.delete(key));
      }
    }
    return response;
  }
  window.fetch = async (input,options) => {
    const key = match(input,options);
    if (!key) return request(input,options);
    const pending = active.get(key);
    if (pending) {
      const ready = await pending.catch(()=>null);
      if (ready && !ready.bodyUsed) return ready.clone();
    }
    const work = shared(key,input,options);
    active.set(key,work);
    try { return await work; }
    finally { if (active.get(key) === work) active.delete(key); }
  };
})();
