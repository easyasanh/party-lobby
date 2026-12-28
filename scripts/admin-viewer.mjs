#!/usr/bin/env node
/**
 * Boardroom Arcade - Private Backend Admin Console (Local-Only, NEVER deployed to web)
 *
 * Inspects `admin_telemetry/sessions` from Firebase Realtime Database (or an exported JSON file):
 *   - Every lobby created (room code, date/time, online status, total duration, host device)
 *   - Every player who joined (names, join/leave times, reconnects, kicks, connected duration)
 *   - Every game played (game name, settings, start/end timestamps, duration, completed vs exited)
 *   - Per-game scores & winners + overall room Trophy Board scores
 *
 * Usage:
 *   1) Live with Firebase Service Account JSON (recommended):
 *        Place key at ./serviceAccountKey.json (gitignored) OR set GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json
 *        npm run admin
 *        npm run admin -- --html          # Also generates & opens local admin-report.html
 *        npm run admin -- --room ABCD     # Filter by room code
 *        npm run admin -- --player Maya   # Filter by player name
 *        npm run admin -- --days 7        # Last 7 days only
 *
 *   2) Live with an OAuth access token:
 *        FIREBASE_TOKEN="$(gcloud auth print-access-token)" npm run admin
 *
 *   3) Zero-key mode from Firebase Console Export JSON:
 *        npm run admin -- --file ~/Downloads/admin_telemetry.json --html
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DB_URL = 'https://hitster-party-8d788-default-rtdb.firebaseio.com';
const TELEMETRY_PATH = 'admin_telemetry/sessions';

function parseArgs(argv) {
  const opts = {
    file: null,
    room: null,
    player: null,
    days: null,
    html: false,
    out: path.join(PROJECT_ROOT, 'admin-report.html'),
    key: process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(PROJECT_ROOT, 'serviceAccountKey.json'),
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--html') opts.html = true;
    else if (a === '--file' && argv[i + 1]) opts.file = argv[++i];
    else if (a === '--room' && argv[i + 1]) opts.room = argv[++i].toUpperCase().trim();
    else if (a === '--player' && argv[i + 1]) opts.player = argv[++i].toLowerCase().trim();
    else if (a === '--days' && argv[i + 1]) opts.days = Number(argv[++i]);
    else if (a === '--key' && argv[i + 1]) opts.key = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.out = path.resolve(argv[++i]);
  }
  return opts;
}

function base64url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getAccessTokenFromServiceAccount(keyPath) {
  const raw = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(
    JSON.stringify({
      iss: raw.client_email,
      scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const sig = base64url(signer.sign(raw.private_key));
  const assertion = `${header}.${claim}.${sig}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function loadSessions(opts) {
  if (opts.file) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(opts.file), 'utf8'));
    if (parsed?.admin_telemetry?.sessions) return parsed.admin_telemetry.sessions;
    if (parsed?.sessions) return parsed.sessions;
    return parsed || {};
  }

  let token = process.env.FIREBASE_TOKEN || '';
  if (!token) {
    if (!fs.existsSync(opts.key)) {
      console.error('\n[Admin Viewer] No Firebase Service Account key found.');
      console.error(`Expected at: ${opts.key}`);
      console.error('\nTwo quick ways to view your backend logs:');
      console.error('  Option A (Live API):');
      console.error('    1. Open Firebase Console -> Project Settings -> Service accounts -> Generate new private key');
      console.error(`    2. Save as ${path.join(PROJECT_ROOT, 'serviceAccountKey.json')} (already gitignored)`);
      console.error('    3. Run: npm run admin -- --html\n');
      console.error('  Option B (Zero-Key Export):');
      console.error('    1. Open https://console.firebase.google.com/project/hitster-party-8d788/database/hitster-party-8d788-default-rtdb/data/~2Fadmin_telemetry');
      console.error('    2. Click the three-dot menu -> Export JSON');
      console.error('    3. Run: npm run admin -- --file ~/Downloads/<exported>.json --html\n');
      process.exit(1);
    }
    token = await getAccessTokenFromServiceAccount(opts.key);
  }

  const url = `${DB_URL}/${TELEMETRY_PATH}.json?access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Firebase read failed (${res.status}): ${await res.text()}`);
  }
  return (await res.json()) || {};
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec || 0)));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return `${m}m ${rem}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function fmtDate(ms) {
  if (!ms) return '-';
  return new Date(ms).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function normalizeSessions(rawMap, opts) {
  const cutoff = opts.days ? Date.now() - opts.days * 86400 * 1000 : 0;
  return Object.values(rawMap || {})
    .filter((s) => s && typeof s === 'object' && s.roomCode)
    .map((s) => {
      const players = Object.values(s.players || {}).sort(
        (a, b) => (a.firstJoinedAt || 0) - (b.firstJoinedAt || 0)
      );
      const games = Object.values(s.games || {})
        .map((g) => {
          const duration =
            g.durationSec ||
            (g.endedAt && g.startedAt ? Math.max(0, Math.round((g.endedAt - g.startedAt) / 1000)) : 0);
          return { ...g, durationSec: duration };
        })
        .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
      const lobbyDuration =
        s.lobbyDurationSec ||
        (s.lastActiveAt && s.createdAt
          ? Math.max(0, Math.round((s.lastActiveAt - s.createdAt) / 1000))
          : 0);
      return {
        ...s,
        players,
        games,
        scoreboard: Array.isArray(s.scoreboard) ? s.scoreboard : [],
        events: Object.values(s.events || {}).sort((a, b) => (a.ts || 0) - (b.ts || 0)),
        lobbyDurationSec: lobbyDuration,
      };
    })
    .filter((s) => {
      if (cutoff && (s.createdAt || 0) < cutoff) return false;
      if (opts.room && s.roomCode.toUpperCase() !== opts.room) return false;
      if (opts.player) {
        const hit = s.players.some((p) => (p.name || '').toLowerCase().includes(opts.player));
        if (!hit) return false;
      }
      return true;
    })
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function printTerminalSummary(sessions) {
  console.log('\n====================================================================');
  console.log('  BOARDROOM ARCADE - BACKEND ACTIVITY LOG (PRIVATE LOCAL CONSOLE)');
  console.log('====================================================================');
  if (sessions.length === 0) {
    console.log('  No sessions recorded matching your filters yet.');
    console.log('====================================================================\n');
    return;
  }

  const uniquePlayers = new Set();
  const gameCounts = new Map();
  let totalGames = 0;
  let totalGameSec = 0;

  for (const s of sessions) {
    for (const p of s.players) uniquePlayers.add((p.name || '').trim().toLowerCase());
    for (const g of s.games) {
      totalGames += 1;
      totalGameSec += g.durationSec || 0;
      const cur = gameCounts.get(g.gameName || g.gameId) || { plays: 0, totalSec: 0 };
      cur.plays += 1;
      cur.totalSec += g.durationSec || 0;
      gameCounts.set(g.gameName || g.gameId, cur);
    }
  }

  console.log(
    `  Lobbies: ${sessions.length}  |  Unique Names: ${uniquePlayers.size}  |  Games Played: ${totalGames}  |  Playtime: ${fmtDuration(totalGameSec)}`
  );
  console.log('--------------------------------------------------------------------');

  for (const s of sessions) {
    const status = s.hostOnline ? 'LIVE' : 'ENDED';
    console.log(
      `\n[${status}] Room ${s.roomCode}  |  ${fmtDate(s.createdAt)}  |  Duration: ${fmtDuration(s.lobbyDurationSec)}  |  ${s.device || '-'}${s.hostIp ? `  |  ${s.hostIp}${s.hostLocation ? ` (${s.hostLocation})` : ''}` : ''}`
    );
    if (s.players.length > 0) {
      const pLine = s.players
        .map(
          (p) =>
            `${p.name} (${fmtDuration(p.totalConnectedSec)}${p.ip ? `, ${p.ip}${p.location ? ` - ${p.location}` : ''}` : ''}${p.device ? `, ${p.device}` : ''}${p.connected ? ', online' : ''}${p.kicked ? ', kicked' : ''})`
        )
        .join(', ');
      console.log(`  Players (${s.players.length}): ${pLine}`);
    } else {
      console.log('  Players: none joined');
    }

    if (s.games.length > 0) {
      console.log(`  Games Played (${s.games.length}):`);
      for (const g of s.games) {
        const scoresStr =
          Array.isArray(g.scores) && g.scores.length > 0
            ? g.scores.map((sc) => `${sc.name}: ${sc.points}${sc.win ? ' [WIN]' : ''}`).join(' | ')
            : 'no scores recorded';
        console.log(
          `    - ${g.gameName || g.gameId} [${g.status}] (${fmtDuration(g.durationSec)}) @ ${fmtDate(g.startedAt)}`
        );
        console.log(`      Scores: ${scoresStr}`);
      }
    }

    if (s.scoreboard.length > 0) {
      const sb = s.scoreboard.map((x) => `${x.name}: ${x.points} (${x.wins}W)`).join(' | ');
      console.log(`  Room Trophy Board: ${sb}`);
    }
  }

  if (gameCounts.size > 0) {
    console.log('\n--------------------------------------------------------------------');
    console.log('  Game Popularity & Average Duration:');
    const sortedGames = [...gameCounts.entries()].sort((a, b) => b[1].plays - a[1].plays);
    for (const [name, stat] of sortedGames) {
      const avg = Math.round(stat.totalSec / Math.max(1, stat.plays));
      console.log(`    ${name.padEnd(20)} ${String(stat.plays).padStart(3)} plays  |  total ${fmtDuration(stat.totalSec).padEnd(8)} |  avg ${fmtDuration(avg)}`);
    }
  }
  console.log('====================================================================\n');
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateLocalHtml(sessions, outPath) {
  const safeJson = JSON.stringify(sessions).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Boardroom Arcade - Private Backend Activity Console</title>
<style>
  :root { --pine:#14453a; --dark:#0d3129; --cream:#f4ebd9; --ink:#111312; --ochre:#e59f3c; --crimson:#d64545; --mint:#2ec4b6; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:var(--pine); color:var(--cream); padding:20px; }
  .wrap { max-width:1280px; margin:0 auto; }
  .bar { background:var(--dark); border:3px solid var(--ink); box-shadow:4px 4px 0 var(--ink); padding:16px 20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; }
  .kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px; margin-bottom:18px; }
  .kpi { background:var(--cream); color:var(--ink); border:3px solid var(--ink); box-shadow:4px 4px 0 var(--ink); padding:14px 16px; }
  .kpi .v { font-size:1.7rem; font-weight:900; color:var(--pine); }
  .kpi .k { font-size:0.75rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; opacity:0.75; }
  .filters { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px; }
  input { background:var(--cream); color:var(--ink); border:2px solid var(--ink); padding:8px 12px; font-weight:700; min-width:220px; }
  .session { background:var(--cream); color:var(--ink); border:3px solid var(--ink); box-shadow:5px 5px 0 var(--ink); margin-bottom:16px; overflow:hidden; }
  .session-head { background:var(--dark); color:var(--cream); padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-bottom:3px solid var(--ink); }
  .session-body { padding:14px 16px; display:grid; gap:14px; }
  .pill { display:inline-block; padding:3px 9px; border:2px solid var(--ink); font-size:0.75rem; font-weight:800; background:var(--ochre); color:var(--ink); }
  .pill.live { background:var(--mint); }
  .pill.done { background:#c6ebd8; }
  .pill.exit { background:#f5d5a7; }
  .pill.abandoned { background:var(--crimson); color:var(--cream); }
  table { width:100%; border-collapse:collapse; font-size:0.88rem; }
  th, td { text-align:left; padding:7px 10px; border-bottom:1.5px solid rgba(17,19,18,0.16); }
  th { font-size:0.74rem; text-transform:uppercase; letter-spacing:0.06em; background:rgba(20,69,58,0.1); }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div>
      <span class="pill">LOCAL-ONLY BACKEND</span>
      <h1 style="margin:6px 0 0;font-size:1.45rem;">Boardroom Arcade Activity &amp; Session Log</h1>
    </div>
    <div style="font-size:0.84rem;opacity:0.85;">Generated: ${escapeHtml(new Date().toLocaleString('en-GB'))}</div>
  </div>
  <div class="kpi-grid" id="kpis"></div>
  <div class="filters">
    <input id="q" type="search" aria-label="Search room, player, or game" />
  </div>
  <div id="list"></div>
</div>
<script>
const SESSIONS = ${safeJson};
const fmtDur = (s) => { s = Math.max(0, Math.round(s||0)); if (s<60) return s+'s'; const m=Math.floor(s/60); if (m<60) return m+'m '+(s%60)+'s'; return Math.floor(m/60)+'h '+(m%60)+'m'; };
const fmtDate = (ms) => ms ? new Date(ms).toLocaleString('en-GB', { dateStyle:'medium', timeStyle:'short' }) : '-';
const esc = (s) => String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function render(q='') {
  const term = q.trim().toLowerCase();
  const rows = SESSIONS.filter(s => !term || JSON.stringify(s).toLowerCase().includes(term));
  const players = new Set();
  let games = 0, playSec = 0, live = 0;
  rows.forEach(s => {
    if (s.hostOnline) live++;
    (s.players||[]).forEach(p => players.add((p.name||'').toLowerCase()));
    (s.games||[]).forEach(g => { games++; playSec += (g.durationSec||0); });
  });
  document.getElementById('kpis').innerHTML = [
    ['Lobbies', rows.length],
    ['Live Now', live],
    ['Unique Players', players.size],
    ['Games Played', games],
    ['Total Playtime', fmtDur(playSec)],
  ].map(([k,v]) => '<div class="kpi"><div class="v">'+esc(v)+'</div><div class="k">'+esc(k)+'</div></div>').join('');

  document.getElementById('list').innerHTML = rows.length === 0
    ? '<div class="session"><div class="session-body">No sessions recorded yet.</div></div>'
    : rows.map(s => {
        const pRows = (s.players||[]).map(p => '<tr><td><strong>'+esc(p.name)+'</strong></td><td>'+esc(p.ip||'-')+(p.location ? '<br><small>'+esc(p.location)+'</small>' : '')+'</td><td>'+esc(p.device||'-')+'</td><td>'+fmtDate(p.firstJoinedAt)+'</td><td>'+fmtDur(p.totalConnectedSec)+'</td><td>'+(p.connected ? 'Online' : (p.kicked ? 'Kicked' : 'Left'))+'</td><td>'+(p.joinCount||1)+'</td></tr>').join('');
        const gRows = (s.games||[]).map(g => {
          const sc = (g.scores||[]).map(x => esc(x.name)+': <strong>'+esc(x.points)+'</strong>'+(x.win?' (WIN)':'')).join(' · ') || '<span style="opacity:0.6">No scores</span>';
          const cls = g.status === 'completed' ? 'done' : g.status === 'abandoned' ? 'abandoned' : 'exit';
          return '<tr><td><strong>'+esc(g.gameName||g.gameId)+'</strong></td><td><span class="pill '+cls+'">'+esc(g.status)+'</span></td><td>'+fmtDate(g.startedAt)+'</td><td>'+fmtDur(g.durationSec)+'</td><td>'+sc+'</td></tr>';
        }).join('');
        return '<div class="session"><div class="session-head"><div><span class="pill '+(s.hostOnline?'live':'')+'">'+(s.hostOnline?'LIVE':'ENDED')+'</span> <strong style="margin-left:8px;font-size:1.1rem;">Room '+esc(s.roomCode)+'</strong></div><div>'+fmtDate(s.createdAt)+' · Duration: '+fmtDur(s.lobbyDurationSec)+' · '+esc(s.device||'-')+(s.hostIp ? ' · '+esc(s.hostIp)+(s.hostLocation ? ' ('+esc(s.hostLocation)+')' : '') : '')+'</div></div><div class="session-body"><div><strong>Players ('+(s.players||[]).length+')</strong><table><thead><tr><th>Name</th><th>IP &amp; Location</th><th>Device</th><th>Joined</th><th>Connected Time</th><th>Status</th><th>Joins</th></tr></thead><tbody>'+(pRows||'<tr><td colspan="7">No players joined</td></tr>')+'</tbody></table></div><div><strong>Games Played ('+(s.games||[]).length+')</strong><table><thead><tr><th>Game</th><th>Status</th><th>Started</th><th>Duration</th><th>Scores</th></tr></thead><tbody>'+(gRows||'<tr><td colspan="5">No games launched</td></tr>')+'</tbody></table></div></div></div>';
      }).join('');
}
document.getElementById('q').addEventListener('input', (e) => render(e.target.value));
render();
</script>
</body>
</html>`;
  fs.writeFileSync(outPath, html, 'utf8');
  console.log(`Local HTML admin console written to: ${outPath}`);
  if (process.platform === 'darwin') {
    exec(`open "${outPath}"`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: npm run admin -- [--html] [--room CODE] [--player NAME] [--days N] [--file export.json] [--key serviceAccountKey.json]');
    return;
  }
  const raw = await loadSessions(opts);
  const sessions = normalizeSessions(raw, opts);
  printTerminalSummary(sessions);
  if (opts.html) {
    generateLocalHtml(sessions, opts.out);
  }
}

main().catch((err) => {
  console.error('[Admin Viewer Error]', err.message);
  process.exit(1);
});
