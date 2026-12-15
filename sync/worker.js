// ischgl-sync: shared packing list for the family trip site.
// One Durable Object holds the whole state, so every write sees the latest data.
const PEOPLE = ['משפחתי','עמית','מושיק','רויטל','תמר','יונתן','אילון'];
const H = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type',
  'cache-control': 'no-store',
  'content-type': 'application/json; charset=utf-8',
};
const str = (v, n) => typeof v === 'string' && v.length <= n;
const empty = () => ({ done: {}, gone: {}, ren: {}, extra: [] });

function apply(people, ops) {
  if (!ops || typeof ops !== 'object') return;
  for (const p of Object.keys(ops)) {
    if (!PEOPLE.includes(p)) continue;
    const d = ops[p], P = (people[p] ||= empty());
    for (const m of ['done', 'gone']) for (const [id, v] of Object.entries(d[m] || {})) {
      if (!str(id, 40)) continue;
      if (v) P[m][id] = 1; else delete P[m][id];
    }
    for (const [id, v] of Object.entries(d.ren || {})) {
      if (!str(id, 40)) continue;
      if (str(v, 200) && v) P.ren[id] = v; else delete P.ren[id];
    }
    for (const [id, x] of Object.entries(d.ex || {})) {
      if (!str(id, 40)) continue;
      const i = P.extra.findIndex(e => e.id === id);
      if (x === null) { if (i >= 0) P.extra.splice(i, 1); continue; }
      if (!x || !str(x.n, 200) || !str(x.g, 60)) continue;
      const item = { id, g: x.g, n: x.n, s: str(x.s, 200) ? x.s : '' };
      if (i >= 0) P.extra[i] = item; else if (P.extra.length < 300) P.extra.push(item);
    }
  }
}

export class Gear {
  constructor(ctx) { this.ctx = ctx; }
  async fetch(req) {
    let s = (await this.ctx.storage.get('s')) || { rev: 0, people: {} };
    if (req.method === 'POST') {
      const body = await req.text();
      if (body.length > 65536) return new Response('{"error":"too big"}', { status: 413, headers: H });
      let d; try { d = JSON.parse(body); } catch { return new Response('{"error":"bad json"}', { status: 400, headers: H }); }
      apply(s.people, d.ops);
      s.rev++;
      await this.ctx.storage.put('s', s);
    }
    return new Response(JSON.stringify(s), { headers: H });
  }
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    const u = new URL(req.url);
    if (u.pathname !== '/gear' || !['GET', 'POST'].includes(req.method))
      return new Response('{"error":"not found"}', { status: 404, headers: H });
    const stub = env.GEAR.get(env.GEAR.idFromName('ischgl2027'));
    return stub.fetch(req);
  },
};
