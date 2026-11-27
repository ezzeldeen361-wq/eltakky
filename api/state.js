'use strict';
const A = require('../lib/auth'), kv = require('../lib/kv');
module.exports = async (req, res) => {
  if (!A.isAdmin(req)) return A.send(res, 401, { error: 'سجّل دخول' });
  try {
    const [menu, summary, ops, oplog, seen] = await Promise.all(['menu', 'summary', 'ops', 'oplog', 'seen'].map(k => kv.get(k)));
    A.send(res, 200, { menu, summary, ops: ops || [], oplog: oplog || [], seen: seen || 0, now: Date.now(), db: kv.configured() });
  } catch (e) { A.send(res, 500, { error: e.message }); }
};
