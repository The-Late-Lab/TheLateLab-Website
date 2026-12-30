// Only exact, already published Dev bundles. Do not send first-party cookies or headers.
(() => {
  const objects = /*OBJECTS*/{};
  const original = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request ? request.url : input, document.baseURI);
    const method = options?.method || request?.method || 'GET';
    if (url.origin !== location.origin || !Object.hasOwn(objects, url.pathname)
        || !['GET', 'HEAD'].includes(method)) return original(input, options);
    const headers = new Headers();
    const range = new Headers(options?.headers || request?.headers).get('Range');
    if (range) headers.set('Range', range);
    return original(objects[url.pathname] + url.search, {
      method, mode: 'cors', credentials: 'omit', headers,
      signal: options?.signal || request?.signal,
      cache: options?.cache || request?.cache || 'default'
    });
  };
})();
