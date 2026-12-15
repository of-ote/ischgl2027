// ischgl-sync: shared packing list, trip expenses and family journal for the trip site.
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
  async json(req, max) {
    const body = await req.text();
    if (body.length > max) throw new Response('{"error":"too big"}', { status: 413, headers: H });
    try { return JSON.parse(body); } catch { throw new Response('{"error":"bad json"}', { status: 400, headers: H }); }
  }
  async fetch(req) {
    try { return await this.route(req); } catch (r) { if (r instanceof Response) return r; throw r; }
  }
  async route(req) {
    const S = this.ctx.storage, path = new URL(req.url).pathname, post = req.method === 'POST';
    const out = o => new Response(JSON.stringify(o), { headers: H });

    if (path === '/gear') {
      const s = (await S.get('s')) || { rev: 0, people: {} };
      if (post) { apply(s.people, (await this.json(req, 65536)).ops); s.rev++; await S.put('s', s); }
      return out(s);
    }

    if (path === '/exp') {
      let list = (await S.get('exp')) || [];
      if (post) {
        const d = await this.json(req, 8192);
        if (d.op === 'add' && d.x && str(d.x.id, 40) && !list.some(e => e.id === d.x.id)) {
          const x = d.x, amt = Number(x.amt);
          if (amt > 0 && amt < 100000 && ['EUR', 'CHF', 'ILS'].includes(x.cur) && str(x.cat, 40) && list.length < 2000)
            list.push({ id: x.id, t: Number(x.t) || Date.now(), amt: Math.round(amt * 100) / 100, cur: x.cur, cat: x.cat,
              note: str(x.note, 200) ? x.note : '', who: PEOPLE.includes(x.who) ? x.who : '' });
        } else if (d.op === 'del' && str(d.id, 40)) list = list.filter(e => e.id !== d.id);
        await S.put('exp', list);
      }
      return out(list);
    }

    if (path === '/jr') {
      let list = (await S.get('jr')) || [];
      if (post) {
        const d = await this.json(req, 1200000);
        if (d.op === 'add' && d.x && str(d.x.id, 40) && !list.some(e => e.id === d.x.id) && list.length < 500) {
          const x = d.x, ph = typeof x.photo === 'string' && x.photo.startsWith('data:image/jpeg;base64,') && x.photo.length < 1100000;
          if (PEOPLE.includes(x.who) && str(x.day, 10) && str(x.text, 1000) && (x.text.trim() || ph)) {
            if (ph) await S.put('ph:' + x.id, x.photo.slice(23));
            list.push({ id: x.id, t: Number(x.t) || Date.now(), day: x.day, who: x.who, text: x.text.trim(), ph: ph ? 1 : 0 });
          }
        } else if (d.op === 'del' && str(d.id, 40)) {
          list = list.filter(e => e.id !== d.id); await S.delete('ph:' + d.id);
        }
        await S.put('jr', list);
      }
      return out(list);
    }

    if (path.startsWith('/ph/') && !post) {
      const b64 = await S.get('ph:' + decodeURIComponent(path.slice(4)));
      if (!b64) return new Response('', { status: 404, headers: H });
      const bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' } });
    }
    return new Response('{"error":"not found"}', { status: 404, headers: H });
  }
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    const path = new URL(req.url).pathname;
    const ok = ['/gear', '/exp', '/jr'].includes(path) || (path.startsWith('/ph/') && req.method === 'GET');
    if (!ok || !['GET', 'POST'].includes(req.method))
      return new Response('{"error":"not found"}', { status: 404, headers: H });
    const stub = env.GEAR.get(env.GEAR.idFromName('ischgl2027'));
    return stub.fetch(req);
  },
};
