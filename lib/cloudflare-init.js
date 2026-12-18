// Cloudflare wiring for the Next.js build. No third-party SDK: the game
// talks to the same-origin Worker API (/api/*) in lib/game.js, so this file
// only boots the backend (auth check + leaderboard load).
import { initBackend } from './game.js';

if (typeof initBackend === 'function') initBackend();
