// Only this Dev page uses the bundle map. No worker or persistent browser state.
(() => {
  const assets = {};
  const root = new URL("./", document.currentScript.src);
  const revision = new URL(document.currentScript.src).searchParams.get('v');
  const metadata = new Set(['StreamingAssets/aa/settings.json', 'StreamingAssets/aa/catalog.bin', 'StreamingAssets/aa/catalog.hash']);
  const fetchFile = window.fetch.bind(window);
  window.fetch = async (input, options) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const method = options?.method || input.method || "GET";
    const name = decodeURI(url.pathname.slice(root.pathname.length));
    if (method !== "GET" || url.origin !== root.origin || !url.pathname.startsWith(root.pathname))
      return fetchFile(input, options);
    // Version only the Dev catalog. Bundles already carry their content hashes.
    if (revision && metadata.has(name)) {
      url.searchParams.set('v', revision);
      return fetchFile(input instanceof Request ? new Request(url, input) : url.href, options);
    }
    if (!Object.hasOwn(assets, name)) return fetchFile(input, options);
    const [original, size, expected, patch] = assets[name];
    const signal = options?.signal || input.signal;
    async function read(url, method) {
      const result = await fetchFile(url, {signal});
      if (!result.ok) throw Error("Missing source for " + name);
      return result[method]();
    }
    const [originalBytes, segments] = await Promise.all([
      read(original, 'arrayBuffer'),
      Array.isArray(patch) ? patch : read(new URL(patch, root), 'json')
    ]);
    const base = new Uint8Array(originalBytes);
    const bytes = new Uint8Array(size);
    let cursor = 0;
    for (const part of segments) {
      const run = Array.isArray(part) ? base.subarray(part[0], part[0]+part[1])
        : Uint8Array.from(atob(part), c => c.charCodeAt(0));
      bytes.set(run, cursor);
      cursor += run.length;
    }
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const hash = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
    if (cursor !== size || hash !== expected) throw Error("Dev asset mismatch for " + name);
    return new Response(bytes, {headers: {"Content-Type":"application/octet-stream","Content-Length":String(size)}});
  };
})();
