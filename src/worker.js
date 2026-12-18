// missile.io Worker: serves the static game (Workers Static Assets) and the
// /api/* backend (Google OAuth + D1 leaderboard with server-side anti-cheat).
// Free tier only: Workers + D1, no other Cloudflare services.
//
// Required Worker secrets (set with `wrangler secret put`):
//   GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET
// Optional var: GOOGLE_OAUTH_REDIRECT_URI (defaults to
// <request origin>/api/auth/callback — register exactly that URI in Google).

const SESSION_COOKIE = 'missile_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_PTS_PER_SEC = 100; // game's theoretical max is ~89 pts/sec
const DIFFICULTIES = new Set(['easy', 'normal', 'hard']);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(value, req, maxAgeSec) {
  const secure = new URL(req.url).protocol === 'https:';
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

function randomToken(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function redirectUri(env, req) {
  if (env.GOOGLE_OAUTH_REDIRECT_URI) return env.GOOGLE_OAUTH_REDIRECT_URI;
  return new URL('/api/auth/callback', req.url).toString();
}

// Returns { id, name, email, avatar } for a valid, unexpired session, else null.
async function getSessionUser(env, req) {
  const sid = parseCookies(req)[SESSION_COOKIE];
  if (!sid) return null;
  return await env.DB.prepare(
    'SELECT s.user_id AS id, u.name, u.email, u.avatar FROM sessions s ' +
    'JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?'
  ).bind(sid, Date.now()).first();
}

// --- Auth: Google OAuth (authorization-code flow) ---

async function handleAuthGoogle(env, req) {
  if (!env.GOOGLE_OAUTH_CLIENT_ID) {
    return json({ error: 'Google sign-in is not configured yet' }, 500);
  }
  const state = randomToken(16);
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', env.GOOGLE_OAUTH_CLIENT_ID);
  url.searchParams.set('redirect_uri', redirectUri(env, req));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  url.searchParams.set('prompt', 'select_account');
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.toString(),
      // State is verified in the callback; short-lived, callback-path only.
      'Set-Cookie': `oauth_state=${state}; Path=/api/auth/callback; HttpOnly; SameSite=Lax; Max-Age=600`,
    },
  });
}

async function handleAuthCallback(env, req) {
  const fail = () => Response.redirect(new URL('/?auth=failed', req.url).toString(), 302);
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state || parseCookies(req).oauth_state !== state) return fail();
  if (!env.GOOGLE_OAUTH_CLIENT_ID || !env.GOOGLE_OAUTH_CLIENT_SECRET) return fail();

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_OAUTH_CLIENT_ID,
      client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET,
      redirect_uri: redirectUri(env, req),
      grant_type: 'authorization_code',
    }),
  }).catch(() => null);
  if (!tokenRes || !tokenRes.ok) return fail();
  const tokens = await tokenRes.json().catch(() => null);
  if (!tokens || !tokens.access_token) return fail();

  const meRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  }).catch(() => null);
  if (!meRes || !meRes.ok) return fail();
  const profile = await meRes.json().catch(() => null);
  if (!profile || !profile.sub) return fail();

  const now = Date.now();
  const userId = 'g:' + profile.sub;
  await env.DB.prepare(
    'INSERT INTO users (id, google_sub, email, name, avatar, created_at, updated_at) ' +
    'VALUES (?, ?, ?, ?, ?, ?, ?) ' +
    'ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email, name=excluded.name, ' +
    'avatar=excluded.avatar, updated_at=excluded.updated_at'
  ).bind(userId, profile.sub, profile.email || '', profile.name || 'Pilot', profile.picture || '', now, now).run();

  const sessionId = randomToken(32);
  await env.DB.prepare(
    'INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).bind(sessionId, userId, now, now + SESSION_TTL_MS).run();

  // Response.redirect() headers are immutable in Workers — build the
  // redirect manually so the session cookie can be set on it.
  const headers = new Headers({ Location: new URL('/', req.url).toString() });
  headers.append('Set-Cookie', sessionCookie(sessionId, req, SESSION_TTL_MS / 1000));
  headers.append('Set-Cookie', 'oauth_state=; Path=/api/auth/callback; HttpOnly; SameSite=Lax; Max-Age=0');
  return new Response(null, { status: 302, headers });
}

async function handleAuthMe(env, req) {
  const user = await getSessionUser(env, req);
  if (!user) return json({ user: null }, 401);
  return json({ user });
}

async function handleAuthLogout(env, req) {
  const sid = parseCookies(req)[SESSION_COOKIE];
  if (sid) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sid).run();
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', req, 0) });
}

// --- Runs + leaderboard (server-side anti-cheat) ---

async function handleCreateRun(env, req) {
  const user = await getSessionUser(env, req);
  if (!user) return json({ error: 'sign in required' }, 401);
  let body = {};
  try { body = await req.json(); } catch (e) { /* empty body: default difficulty */ }
  const difficulty = DIFFICULTIES.has(body.difficulty) ? body.difficulty : 'normal';
  const runId = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO runs (run_id, user_id, difficulty, started_at) VALUES (?, ?, ?, ?)'
  ).bind(runId, user.id, difficulty, Date.now()).run();
  return json({ runId }, 201);
}

async function handleSubmitScore(env, req) {
  const user = await getSessionUser(env, req);
  if (!user) return json({ error: 'sign in required' }, 401);
  let body;
  try { body = await req.json(); } catch (e) { return json({ error: 'invalid JSON' }, 400); }
  const { runId, score, difficulty, duration } = body || {};
  if (typeof runId !== 'string' || !runId) return json({ error: 'runId required' }, 400);
  if (!Number.isInteger(score) || score < 0) return json({ error: 'score must be a non-negative integer' }, 400);
  if (!DIFFICULTIES.has(difficulty)) return json({ error: 'invalid difficulty' }, 400);
  if (typeof duration !== 'number' || duration < 0) return json({ error: 'invalid duration' }, 400);

  const run = await env.DB.prepare(
    'SELECT run_id, user_id, difficulty, started_at FROM runs WHERE run_id = ?'
  ).bind(runId).first();
  if (!run) return json({ error: 'unknown run' }, 400);
  if (run.user_id !== user.id) return json({ error: 'run belongs to another pilot' }, 403);
  if (run.difficulty !== difficulty) return json({ error: 'run difficulty mismatch' }, 400);

  const existing = await env.DB.prepare(
    'SELECT run_id FROM leaderboard WHERE run_id = ?'
  ).bind(runId).first();
  if (existing) return json({ error: 'run already submitted' }, 409);

  // 100 pts/sec cap, integer-ms math — mirrors the old Firestore rule
  // (score * 10 ms <= elapsed ms), so faking a score takes as long as earning it.
  const elapsedMs = Date.now() - run.started_at;
  if (score * 10 > elapsedMs) {
    return json(
      { error: 'score not earnable in run time', maxScore: Math.floor(elapsedMs / 10) },
      422
    );
  }

  // Name/avatar come from the authenticated user row, never the client.
  await env.DB.prepare(
    'INSERT INTO leaderboard (run_id, user_id, name, avatar, score, difficulty, duration, created_at) ' +
    'VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(runId, user.id, user.name, user.avatar, score, difficulty, duration, Date.now()).run();
  return json({ ok: true, runId }, 201);
}

async function handleGetBoard(env, url) {
  const difficulty = url.searchParams.get('difficulty');
  if (difficulty !== null && !DIFFICULTIES.has(difficulty)) {
    return json({ error: 'invalid difficulty' }, 400);
  }
  // Select one winning run per pilot before limiting the result.
  const query = env.DB.prepare(`
    WITH ranked AS (
      SELECT *, ROW_NUMBER() OVER (
        PARTITION BY user_id ORDER BY score DESC, created_at, run_id
      ) AS position
      FROM leaderboard
      ${difficulty ? 'WHERE difficulty = ?' : ''}
    )
    SELECT run_id AS runId, user_id AS userId, name, avatar, score, difficulty, duration, created_at
    FROM ranked WHERE position = 1
    ORDER BY score DESC, created_at, run_id LIMIT 10
  `);
  const { results } = await (difficulty ? query.bind(difficulty) : query).all();
  return json(results);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        if (url.pathname === '/api/auth/google' && req.method === 'GET') return await handleAuthGoogle(env, req);
        if (url.pathname === '/api/auth/callback' && req.method === 'GET') return await handleAuthCallback(env, req);
        if (url.pathname === '/api/auth/me' && req.method === 'GET') return await handleAuthMe(env, req);
        if (url.pathname === '/api/auth/logout' && req.method === 'POST') return await handleAuthLogout(env, req);
        if (url.pathname === '/api/runs' && req.method === 'POST') return await handleCreateRun(env, req);
        if (url.pathname === '/api/leaderboard' && req.method === 'GET') return await handleGetBoard(env, url);
        if (url.pathname === '/api/leaderboard' && req.method === 'POST') return await handleSubmitScore(env, req);
        return json({ error: 'not found' }, 404);
      } catch (e) {
        console.error('api error', url.pathname, e && e.stack || e);
        return json({ error: 'server error' }, 500);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
