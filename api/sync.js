'use strict';
const A = require('../lib/auth'), kv = require('../lib/kv');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return A.send(res, 405, { error: 'POST only' });
  if (!A.isSync(req)) return A.send(res, 401, { error: 'مفتاح المزامنة غلط' });
  try {
    const b = await A.body(req); const tasks = [kv.set('seen', Date.now())];
    if (b.menu) tasks.push(kv.set('menu', Object.assign({}, b.menu, { at: Date.now() })));
    if (b.summary) tasks.push(kv.set('summary', Object.assign({}, b.summary, { at: Date.now() })));
    await Promise.all(tasks);
    let ops = (await kv.get('ops')) || [];
    if (Array.isArray(b.ack) && b.ack.length) {
      const ids = new Set(b.ack.map(a => a.id)); const done = ops.filter(o => ids.has(o.id));
      ops = ops.filter(o => !ids.has(o.id)); await kv.set('ops', ops);
      const log = ((await kv.get('oplog')) || []); for (const o of done) { const a = b.ack.find(x => x.id === o.id); log.unshift({ id: o.id, label: o.label || o.type, ok: !!a.ok, msg: String(a.msg || '').slice(0, 200), at: Date.now() }); }
      await kv.set('oplog', log.slice(0, 40));
    }
    A.send(res, 200, { ok: true, ops: ops.slice(0, 50) });
  } catch (e) { A.send(res, 500, { error: e.message }); }
};
