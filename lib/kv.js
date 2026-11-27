'use strict';
// تخزين بسيط: Upstash Redis (REST) على Vercel، أو ذاكرة مؤقتة للتجربة المحلية
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
const mem = global.__eltakeMem || (global.__eltakeMem = new Map());
async function cmd(args) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(args) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error('Redis: ' + (j.error || r.status)); return j.result;
}
exports.configured = () => !!(URL_ && TOKEN);
exports.get = async k => { if (!URL_) return mem.has(k) ? JSON.parse(mem.get(k)) : null; const v = await cmd(['GET', k]); return v == null ? null : JSON.parse(v); };
exports.set = async (k, v) => { const s = JSON.stringify(v); if (!URL_) { mem.set(k, s); return; } await cmd(['SET', k, s]); };
