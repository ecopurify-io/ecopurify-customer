/* What the app keeps on a phone or computer is encrypted. The key is made by the browser itself and cannot be read out, not even by this page. */
window.epVault = async () => {
  const mem = {}, P = 'epv_', b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let key = null, chain = Promise.resolve();
  try {
    const db = await new Promise((ok, no) => { const r = indexedDB.open('ecopurify-customer', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = no; });
    const ask = (m, f) => new Promise((ok, no) => { const r = f(db.transaction('k', m).objectStore('k')); r.onsuccess = () => ok(r.result); r.onerror = no; });
    key = await ask('readonly', o => o.get('main'));
    if (!key) { key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await ask('readwrite', o => o.put(key, 'main')); }
  } catch { key = null; } // without a key nothing is written, and the person signs in each time
  try {
    for (const n of Object.keys(localStorage)) {
      if (n.indexOf('eps_') === 0) { if (key) { try { mem[n.slice(4)] = JSON.parse(localStorage.getItem(n)); } catch {} } localStorage.removeItem(n); if (key) put(n.slice(4)); } // written by an older version
      else if (n.indexOf(P) === 0) {
        try { const [iv, d] = localStorage.getItem(n).split('.'), k = n.slice(P.length); mem[k] = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(iv), additionalData: new TextEncoder().encode(k) }, key, un(d)))); }
        catch { localStorage.removeItem(n); } // changed or copied from somewhere else: not used
      }
    }
  } catch {}
  function put(k) {
    if (!(k in mem)) { try { localStorage.removeItem(P + k); } catch {} }
    chain = chain.then(async () => {
      if (!(k in mem)) return localStorage.removeItem(P + k);
      if (!key) return;
      const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(k) }, key, new TextEncoder().encode(JSON.stringify(mem[k])));
      if (k in mem) localStorage.setItem(P + k, b64(iv) + '.' + b64(new Uint8Array(d)));
    }).catch(() => {});
  }
  return { get: k => k in mem ? mem[k] : null, set(k, v) { if (v == null) delete mem[k]; else mem[k] = JSON.parse(JSON.stringify(v)); put(k); }, keys: () => Object.keys(mem) };
};
