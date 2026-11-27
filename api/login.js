'use strict';
const A = require('../lib/auth'), kv = require('../lib/kv');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return A.send(res, 405, { error: 'POST only' });
  if (!process.env.ADMIN_PASSWORD) return A.send(res, 500, { error: 'ADMIN_PASSWORD مش متضبط في Vercel' });
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim(); const key = 'fail:' + ip;
  const f = (await kv.get(key).catch(() => null)) || { n: 0, t: 0 };
  if (f.n >= 8 && Date.now() - f.t < 10 * 60e3) return A.send(res, 429, { error: 'محاولات كتير غلط. استنى 10 دقايق' });
  const b = await A.body(req);
  if (!A.checkPassword(String(b.password || ''))) { await kv.set(key, { n: f.n + 1, t: Date.now() }).catch(() => {}); return A.send(res, 401, { error: 'كلمة المرور غلط' }); }
  await kv.set(key, { n: 0, t: 0 }).catch(() => {}); A.send(res, 200, { token: A.sign(14) });
};
