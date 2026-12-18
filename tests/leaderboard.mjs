// Run with node --test tests/leaderboard.mjs on Node 22.13+.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'));
  const env = { DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        args: [],
        bind(...args) { this.args = args; return this; },
        first() { return stmt.get(...this.args); },
        all() { return { results: stmt.all(...this.args) }; },
        run() { return stmt.run(...this.args); }
      };
    }
  } };
  const request = (path, data) => worker.fetch(new Request('https://test.invalid/api/' + path, {
    headers: { Cookie: 'missile_session=test' },
    ...(data ? { method: 'POST', body: JSON.stringify(data) } : {})
  }), env);
  for (let i = 0; i < 11; i++) {
    db.prepare('INSERT INTO users (id, google_sub, created_at, updated_at) VALUES (?, ?, 0, 0)').run('u'+i, 'sub'+i);
  }
  return { db, request };
}

test('top ten distinct pilots, with filters applied before ranking', async () => {
  const { db, request } = fixture();
  for (let i = 0; i < 71; i++) {
    const pilot = 'u' + Math.max(0, i - 60);
    const mode = i < 60 ? 'easy' : 'hard';
    db.prepare('INSERT INTO runs VALUES (?, ?, ?, 0)').run('r'+i, pilot, mode);
    db.prepare("INSERT INTO leaderboard VALUES (?, ?, 'Pilot', '', ?, ?, 30, ?)").run('r'+i, pilot, 100-i, mode, i);
  }
  const board = await (await request('leaderboard')).json();
  assert.equal(board.length, 10);
  assert.equal(new Set(board.map(row => row.userId)).size, 10);
  assert.equal(board[0].score, 100);
  const hard = await (await request('leaderboard?difficulty=hard')).json();
  assert.equal(hard[0].score, 40);
  assert.equal(hard.length, 10);
  assert.equal((await request('leaderboard?difficulty=unknown')).status, 400);
  db.close();
});

test('signed-in pilot can submit once, only for the selected difficulty', async () => {
  const { db, request } = fixture();
  db.prepare("INSERT INTO sessions VALUES ('test','u0',0,?)").run(Date.now()+60000);
  const { runId } = await (await request('runs', { difficulty: 'hard' })).json();
  assert.ok(runId);
  db.prepare('UPDATE runs SET started_at = ?').run(Date.now()-10000);
  const score = { runId, score: 10, difficulty: 'hard', duration: 10 };
  assert.equal((await request('leaderboard', { ...score, difficulty: 'easy' })).status, 400);
  assert.equal((await request('leaderboard', score)).status, 201);
  assert.equal((await request('leaderboard', score)).status, 409);
  db.close();
});
