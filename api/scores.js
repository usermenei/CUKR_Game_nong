/* Shared leaderboard for Magic Arcade: a Vercel serverless function that keeps scores in Upstash Redis
   (through its REST API, so no npm packages are needed).

   Setup: in the Vercel project open Storage -> Create Database -> Upstash for Redis (free plan),
   connect it to this project, then redeploy. The connection adds KV_REST_API_URL and KV_REST_API_TOKEN
   (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN work too, with or without a custom prefix).

   GET  /api/scores                           -> { ok, t, top:{merge,memory,space}, teams:{yellow,green,red,blue} }
   POST /api/scores  {name, team, game, score} -> the same, plus me:{game, rank, of, best} for the sender

   Data: cukr:top:<game>      sorted set, best score per player (member "team|lowercased name")
         cukr:names           hash, member -> name as last typed
         cukr:teams           hash, "<team>:total|games|merge|memory|space" -> sums over every game played
         cukr:teambest        sorted set, team -> best single score
         cukr:players:<team>  set of lowercased names
         cukr:egg             set of members who have cleared the Star Rebels secret mission (the finder count)

   The event closes at EVENT_CLOSE_AT (an ISO time; default midnight Thai time, 27 Dec 2026): after it,
   plus a short grace for games that ended right at the deadline, new scores are refused. */
'use strict';

const GAMES = { merge: 2000000, memory: 50000, space: 2000000 };   // game -> highest believable score
const TEAMS = ['yellow', 'green', 'red', 'blue'];
const K = 'cukr:';                                                  // key prefix
const PER_MIN = 60;                                                 // score posts allowed per IP per minute
const CLOSE_AT = Date.parse(process.env.EVENT_CLOSE_AT || '2026-12-27T00:00:00+07:00');
const GRACE = 120000;                                               // ms after closing that in-flight scores still count
const EGG_PTS = 1000000;                                            // the secret mission bonus, paid every time
const MAX_EGGS = 30;                                                // most secret missions believable in one run

function env(...suffixes) {
  for (const s of suffixes) for (const k of Object.keys(process.env)) if (k.endsWith(s) && process.env[k]) return process.env[k];
  return '';
}
const DB_URL = env('KV_REST_API_URL', 'REDIS_REST_URL').replace(/\/+$/, '');
const DB_TOKEN = env('KV_REST_API_TOKEN', 'REDIS_REST_TOKEN');

async function redis(cmds) {
  const r = await fetch(DB_URL + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + DB_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds.map(c => c.map(String))),
  });
  if (!r.ok) throw new Error('database replied ' + r.status);
  return (await r.json()).map(x => { if (x && x.error) throw new Error(x.error); return x ? x.result : null; });
}
const pairs = flat => { const out = []; for (let i = 0; flat && i < flat.length; i += 2) out.push([flat[i], Number(flat[i + 1]) || 0]); return out; };

async function boards(me) {
  const games = Object.keys(GAMES);
  const cmds = games.map(g => ['ZREVRANGE', K + 'top:' + g, 0, 9, 'WITHSCORES']);
  cmds.push(['HGETALL', K + 'teams'], ['ZRANGE', K + 'teambest', 0, -1, 'WITHSCORES']);
  for (const t of TEAMS) cmds.push(['SCARD', K + 'players:' + t]);
  cmds.push(['SCARD', K + 'egg']);
  if (me) cmds.push(['ZREVRANK', K + 'top:' + me.game, me.member], ['ZSCORE', K + 'top:' + me.game, me.member], ['ZCARD', K + 'top:' + me.game]);
  const res = await redis(cmds);

  const lists = games.map((g, i) => pairs(res[i]));
  const members = [...new Set(lists.flat().map(([m]) => m))];
  const names = members.length ? (await redis([['HMGET', K + 'names', ...members]]))[0] || [] : [];
  const nameOf = {};
  members.forEach((m, i) => { nameOf[m] = names[i] || m.slice(m.indexOf('|') + 1); });
  const top = {};
  games.forEach((g, i) => {
    top[g] = lists[i].map(([m, s]) => ({ name: nameOf[m], team: m.slice(0, m.indexOf('|')), score: Math.round(s) }));
  });

  const sums = {}; for (const [f, v] of pairs(res[games.length])) sums[f] = v;
  const best = {}; for (const [t, v] of pairs(res[games.length + 1])) best[t] = Math.round(v);
  const teams = {};
  TEAMS.forEach((t, i) => {
    teams[t] = { total: sums[t + ':total'] || 0, games: sums[t + ':games'] || 0, best: best[t] || 0,
      merge: sums[t + ':merge'] || 0, memory: sums[t + ':memory'] || 0, space: sums[t + ':space'] || 0,
      players: Number(res[games.length + 2 + i]) || 0 };
  });

  const out = { ok: true, t: Date.now(), closeAt: CLOSE_AT, eggs: Number(res[games.length + 2 + TEAMS.length]) || 0, top, teams };
  if (me) {
    const b = games.length + 3 + TEAMS.length, rank = res[b];
    out.me = { game: me.game, rank: rank == null ? null : Number(rank), best: Math.round(Number(res[b + 1]) || 0), of: Number(res[b + 2]) || 0 };
  }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!DB_URL || !DB_TOKEN) return res.status(503).json({ ok: false, error: 'no-database' });
  try {
    if (req.method === 'GET') {
      const out = await boards(null);
      res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');   // spare the database when many visitors poll
      return res.status(200).json(out);
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ ok: false, error: 'method' }); }

    if (Date.now() > CLOSE_AT + GRACE) return res.status(403).json({ ok: false, error: 'closed' });
    let b = {};
    try { b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); } catch (_) { b = {}; }
    const game = String(b.game || ''), team = String(b.team || '');
    let score = Math.floor(Number(b.score));
    const name = Array.from(String(b.name || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim()).slice(0, 16).join('').trim();
    // Star Rebels: each cleared secret mission adds a million, so the believable top score rises with it
    let eggs = game === 'space' ? Math.floor(Number(b.egg === true ? 1 : b.egg)) || 0 : 0;
    eggs = Math.max(0, Math.min(MAX_EGGS, eggs, Math.floor(score / EGG_PTS) || 0));
    if (!Object.prototype.hasOwnProperty.call(GAMES, game) || !TEAMS.includes(team) || !name || !(score >= 0) || score > GAMES[game] + eggs * EGG_PTS)
      return res.status(400).json({ ok: false, error: 'bad-input' });

    const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
    const [, n] = await redis([['SET', K + 'rl:' + ip, 0, 'EX', 60, 'NX'], ['INCR', K + 'rl:' + ip]]);
    if (Number(n) > PER_MIN) return res.status(429).json({ ok: false, error: 'too-many' });

    const low = name.toLowerCase(), member = team + '|' + low;
    await redis([
      ...(eggs ? [['SADD', K + 'egg', member]] : []),
      ['ZADD', K + 'top:' + game, 'GT', score, member],      // GT: keeps each player's best
      ['HSET', K + 'names', member, name],
      ['HINCRBY', K + 'teams', team + ':total', score],
      ['HINCRBY', K + 'teams', team + ':games', 1],
      ['HINCRBY', K + 'teams', team + ':' + game, score],
      ['ZADD', K + 'teambest', 'GT', score, team],
      ['SADD', K + 'players:' + team, low],
    ]);
    return res.status(200).json(await boards({ game, member }));
  } catch (e) {
    console.error('scores api:', e && e.message);
    return res.status(500).json({ ok: false, error: 'database' });
  }
};
