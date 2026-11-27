'use strict';
const A = require('../lib/auth'), kv = require('../lib/kv');
const num = v => { const n = Number(v); return isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : null; };
const txt = (v, m) => String(v == null ? '' : v).trim().slice(0, m);
module.exports = async (req, res) => {
  if (!A.isAdmin(req)) return A.send(res, 401, { error: 'سجّل دخول' });
  try {
    let ops = (await kv.get('ops')) || [];
    if (req.method === 'DELETE') { const id = new URL(req.url, 'http://x').searchParams.get('id'); ops = ops.filter(o => o.id !== id); await kv.set('ops', ops); return A.send(res, 200, { ok: true }); }
    if (req.method !== 'POST') return A.send(res, 405, { error: 'POST only' });
    const b = await A.body(req); let op;
    if (b.type === 'product.update') {
      const f = {}; if (b.fields && b.fields.name !== undefined) { f.name = txt(b.fields.name, 80); if (!f.name) return A.send(res, 400, { error: 'الاسم فاضي' }); }
      if (b.fields && b.fields.price !== undefined) { f.price = num(b.fields.price); if (f.price === null) return A.send(res, 400, { error: 'سعر غلط' }); }
      if (b.fields && b.fields.categoryId) f.categoryId = txt(b.fields.categoryId, 40);
      if (b.fields && b.fields.active === false) f.active = false; if (b.fields && b.fields.active === true) f.active = true;
      if (!b.productId || !Object.keys(f).length) return A.send(res, 400, { error: 'بيانات ناقصة' });
      op = { type: 'product.update', productId: txt(b.productId, 40), fields: f, label: txt(b.label, 100) };
    } else if (b.type === 'product.create') {
      const price = num(b.price), name = txt(b.name, 80); if (!name || price === null || !b.categoryId) return A.send(res, 400, { error: 'الاسم والسعر والقسم مطلوبين' });
      op = { type: 'product.create', name, price, categoryId: txt(b.categoryId, 40), label: name };
    } else if (b.type === 'category.create') {
      const name = txt(b.name, 40); if (!name) return A.send(res, 400, { error: 'اسم القسم فاضي' }); op = { type: 'category.create', name, emoji: txt(b.emoji, 4) || '🍽️', label: name };
    } else return A.send(res, 400, { error: 'نوع غير معروف' });
    op.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); op.at = Date.now();
    if (ops.length >= 200) return A.send(res, 400, { error: 'فيه تعديلات كتير مستنية الكاشير. اتأكد إن الكاشير شغّال ومتصل' });
    ops.push(op); await kv.set('ops', ops); A.send(res, 200, { ok: true, op });
  } catch (e) { A.send(res, 500, { error: e.message }); }
};
