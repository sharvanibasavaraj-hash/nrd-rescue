import crypto from 'node:crypto';
const BASE = process.env.TMS_URL, hits = new Map();
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function throttle(key) {            // sliding window, under 30/min
  for (;;) {
    const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < 60000);
    hits.set(key, list);
    if (list.length < 28) return list.push(now);
    await sleep(60000 - (now - list[0]) + 50);
  }
}
export async function tms(key, path, body, idem) {
  let last;
  for (let i = 0; i < 5; i++) {
    await throttle(key);
    try {
      const r = await fetch(BASE + path, {
        method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(8000),
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(idem && { 'Idempotency-Key': idem }) },
        body: body && JSON.stringify(body) });
      if (r.ok) return await r.json();
      last = new Error(`TMS ${r.status} ${await r.text()}`);
      if (r.status === 429) { await sleep((+r.headers.get('retry-after') || 5) * 1000); continue; }
      if (r.status < 500) throw Object.assign(last, { fatal: true });
    } catch (e) { if (e.fatal) throw e; last = e; }
    await sleep(400 * 2 ** i);
  }
  throw last;
}
// Same shipment + action + body = same key, so a lost response never double-writes
export const write = (key, awb, action, body) => tms(key, `/v1/shipments/${awb}/${action}`, body,
  crypto.createHash('sha256').update(awb + action + JSON.stringify(body)).digest('hex'));
const rows = r => Array.isArray(r) ? r : r.data || r.items || r.events || r.results || [r];
export const getNdr = async (key, awb) => rows(await tms(key, `/v1/ndr?awb=${encodeURIComponent(awb)}`))[0];
export async function listNdr(key, maxPages = 3) {
  let page = 1, out = [];
  while (page && maxPages--) { const r = await tms(key, `/v1/ndr?status=open&page=${page}&per_page=50`); out.push(...rows(r)); page = r.next_page; }
  return out;
}