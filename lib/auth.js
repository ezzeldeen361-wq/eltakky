'use strict';
const crypto = require('crypto');
const secret = () => process.env.SESSION_SECRET || ('s:' + (process.env.ADMIN_PASSWORD || ''));
const b64 = b => Buffer.from(b).toString('base64url');
const hmac = s => crypto.createHmac('sha256', secret()).update(s).digest('base64url');
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
exports.sign = (days) => { const p = b64(JSON.stringify({ exp: Date.now() + days * 864e5 })); return p + '.' + hmac(p); };
exports.isAdmin = req => {
  const h = String(req.headers.authorization || ''); const t = h.startsWith('Bearer ') ? h.slice(7) : ''; const [p, s] = t.split('.');
  if (!p || !s || !process.env.ADMIN_PASSWORD || !eq(s, hmac(p))) return false;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()).exp > Date.now(); } catch (e) { return false; }
};
exports.checkPassword = pw => !!process.env.ADMIN_PASSWORD && eq(pw || '', process.env.ADMIN_PASSWORD);
exports.isSync = req => !!process.env.SYNC_KEY && eq(req.headers['x-sync-key'] || '', process.env.SYNC_KEY);
exports.body = async req => { if (req.body && typeof req.body === 'object') return req.body; let s = ''; for await (const c of req) { s += c; if (s.length > 2e6) break; } try { return JSON.parse(s || '{}'); } catch (e) { return {}; } };
exports.send = (res, code, obj) => { res.statusCode = code; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(obj)); };
