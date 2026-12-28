#!/usr/bin/env node
/**
 * Boardroom Arcade - Automated Email Activity Digest
 *
 * Reads `admin_telemetry/sessions` and `admin_telemetry/config/email` from Firebase RTDB
 * and sends a clean HTML + plain-text summary via Gmail SMTP (App Password).
 *
 * Required env vars (in GitHub Actions Secrets or local shell):
 *   FIREBASE_SERVICE_ACCOUNT_JSON  (raw JSON string of your Firebase service account key, or file at ./serviceAccountKey.json)
 *   GMAIL_USER                     (your Gmail address, e.g. you@gmail.com)
 *   GMAIL_APP_PASSWORD             (16-character Google App Password)
 *
 * Optional env / CLI:
 *   --scheduled                    Respects `config.email.frequency` (off / daily / weekly + weekday)
 *   --days 7                       Override lookback window in days
 *   --to someone@example.com       Override recipient email(s)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DB_URL = 'https://hitster-party-8d788-default-rtdb.firebaseio.com';

function parseArgs(argv) {
  const opts = { scheduled: false, days: null, to: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--scheduled') opts.scheduled = true;
    else if (a === '--days' && argv[i + 1]) opts.days = Number(argv[++i]);
    else if (a === '--to' && argv[i + 1]) opts.to = argv[++i];
  }
  return opts;
}

function base64url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getFirebaseAccessToken() {
  let raw;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    raw = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } else {
    const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(PROJECT_ROOT, 'serviceAccountKey.json');
    if (!fs.existsSync(keyPath)) {
      throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON env var or ./serviceAccountKey.json');
    }
    raw = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  }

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
  const assertion = `${header}.${claim}.${base64url(signer.sign(raw.private_key))}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) throw new Error(`OAuth token exchange failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}

async function fetchRtdb(subPath, token) {
  const res = await fetch(`${DB_URL}/${subPath}.json?access_token=${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error(`RTDB read ${subPath} failed (${res.status}): ${await res.text()}`);
  return (await res.json()) || {};
}

function fmtDur(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function fmtDate(ms) {
  if (!ms) return '-';
  return new Date(ms).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildEmail(sessions, days, includeIps) {
  const rangeLabel = days === 1 ? 'Last 24 Hours' : `Last ${days} Days`;
  const uniquePlayers = new Set();
  const gameCounts = new Map();
  let totalGames = 0;
  let totalSec = 0;

  for (const s of sessions) {
    for (const p of s.players) uniquePlayers.add((p.name || '').trim().toLowerCase());
    for (const g of s.games) {
      totalGames += 1;
      totalSec += Number(g.durationSec) || 0;
      const k = g.gameName || g.gameId || 'Unknown';
      const cur = gameCounts.get(k) || { plays: 0, sec: 0 };
      cur.plays += 1;
      cur.sec += Number(g.durationSec) || 0;
      gameCounts.set(k, cur);
    }
  }

  const topGames = [...gameCounts.entries()].sort((a, b) => b[1].plays - a[1].plays).slice(0, 10);

  const subject = `Boardroom Arcade Digest (${rangeLabel}): ${sessions.length} lobbies, ${totalGames} games`;

  const gamesHtml = topGames.length
    ? topGames
        .map(
          ([name, st]) =>
            `<tr><td style="padding:6px 10px;border-bottom:1px solid #ddd;"><strong>${esc(name)}</strong></td><td style="padding:6px 10px;border-bottom:1px solid #ddd;">${st.plays}</td><td style="padding:6px 10px;border-bottom:1px solid #ddd;">${fmtDur(st.sec)}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3" style="padding:8px 10px;">No games played in this window.</td></tr>';

  const sessionsHtml = sessions.length
    ? sessions
        .slice(0, 20)
        .map((s) => {
          const pStr = s.players
            .map((p) => `${esc(p.name)}${includeIps && p.ip ? ` <span style="color:#666">(${esc(p.location ? `${p.location}, ${p.ip}` : p.ip)})</span>` : ''}`)
            .join(', ');
          const gStr = s.games.map((g) => esc(g.gameName || g.gameId)).join(', ');
          return `<tr>
            <td style="padding:7px 10px;border-bottom:1px solid #ddd;"><strong>${esc(s.roomCode)}</strong><br><span style="font-size:12px;color:#555">${fmtDate(s.createdAt)}</span></td>
            <td style="padding:7px 10px;border-bottom:1px solid #ddd;">${fmtDur(s.lobbyDurationSec)}${includeIps && s.hostIp ? `<br><span style="font-size:12px;color:#555">${esc(s.hostLocation ? `${s.hostLocation} (${s.hostIp})` : s.hostIp)}</span>` : ''}</td>
            <td style="padding:7px 10px;border-bottom:1px solid #ddd;">${pStr || 'None'}</td>
            <td style="padding:7px 10px;border-bottom:1px solid #ddd;">${gStr || 'None'}</td>
          </tr>`;
        })
        .join('')
    : '<tr><td colspan="4" style="padding:8px 10px;">No lobbies hosted in this window.</td></tr>';

  const html = `
  <div style="font-family:system-ui,-apple-system,sans-serif;background:#14453a;padding:24px;color:#111312;">
    <div style="max-width:720px;margin:0 auto;background:#f4ebd9;border:3px solid #111312;border-radius:4px;overflow:hidden;">
      <div style="background:#0d3129;color:#f4ebd9;padding:18px 22px;border-bottom:3px solid #111312;">
        <div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#e59f3c;text-transform:uppercase;">Boardroom Arcade Ops</div>
        <h1 style="margin:6px 0 0;font-size:22px;">Activity Digest (${esc(rangeLabel)})</h1>
      </div>
      <div style="padding:20px 22px;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
          <tr>
            <td style="padding:10px;background:#fff;border:2px solid #111312;text-align:center;"><div style="font-size:22px;font-weight:900;color:#14453a;">${sessions.length}</div><div style="font-size:11px;font-weight:800;text-transform:uppercase;">Lobbies</div></td>
            <td style="padding:10px;background:#fff;border:2px solid #111312;text-align:center;"><div style="font-size:22px;font-weight:900;color:#14453a;">${uniquePlayers.size}</div><div style="font-size:11px;font-weight:800;text-transform:uppercase;">Unique Players</div></td>
            <td style="padding:10px;background:#fff;border:2px solid #111312;text-align:center;"><div style="font-size:22px;font-weight:900;color:#14453a;">${totalGames}</div><div style="font-size:11px;font-weight:800;text-transform:uppercase;">Games Played</div></td>
            <td style="padding:10px;background:#fff;border:2px solid #111312;text-align:center;"><div style="font-size:22px;font-weight:900;color:#14453a;">${fmtDur(totalSec)}</div><div style="font-size:11px;font-weight:800;text-transform:uppercase;">Playtime</div></td>
          </tr>
        </table>

        <h3 style="margin:0 0 8px;color:#14453a;text-transform:uppercase;font-size:14px;">Top Games</h3>
        <table style="width:100%;border-collapse:collapse;background:#fff;border:2px solid #111312;margin-bottom:18px;font-size:13px;">
          <thead><tr style="background:#e8dec8;"><th style="text-align:left;padding:6px 10px;">Game</th><th style="text-align:left;padding:6px 10px;">Plays</th><th style="text-align:left;padding:6px 10px;">Total Time</th></tr></thead>
          <tbody>${gamesHtml}</tbody>
        </table>

        <h3 style="margin:0 0 8px;color:#14453a;text-transform:uppercase;font-size:14px;">Recent Lobbies</h3>
        <table style="width:100%;border-collapse:collapse;background:#fff;border:2px solid #111312;font-size:13px;">
          <thead><tr style="background:#e8dec8;"><th style="text-align:left;padding:6px 10px;">Room</th><th style="text-align:left;padding:6px 10px;">Duration</th><th style="text-align:left;padding:6px 10px;">Players</th><th style="text-align:left;padding:6px 10px;">Games</th></tr></thead>
          <tbody>${sessionsHtml}</tbody>
        </table>

        <p style="margin:18px 0 0;font-size:12px;color:#444;">
          Open live dashboard: <a href="https://boardroomarcade.com/#/ops" style="color:#14453a;font-weight:800;">https://boardroomarcade.com/#/ops</a>
        </p>
      </div>
    </div>
  </div>`;

  const text = `${subject}\n\nLobbies: ${sessions.length}\nUnique Players: ${uniquePlayers.size}\nGames Played: ${totalGames}\nPlaytime: ${fmtDur(totalSec)}\n\nLive dashboard: https://boardroomarcade.com/#/ops`;
  return { subject, html, text };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const token = await getFirebaseAccessToken();
  const [rawSessions, emailCfg] = await Promise.all([
    fetchRtdb('admin_telemetry/sessions', token),
    fetchRtdb('admin_telemetry/config/email', token),
  ]);

  const frequency = emailCfg?.frequency || 'weekly';
  const weekday = Number.isInteger(emailCfg?.weekday) ? emailCfg.weekday : 1;
  const includeIps = emailCfg?.includeIps !== false;

  if (opts.scheduled) {
    if (frequency === 'off') {
      console.log('[Digest] Scheduled frequency is OFF. Skipping.');
      return;
    }
    if (frequency === 'weekly' && new Date().getUTCDay() !== weekday) {
      console.log(`[Digest] Weekly digest scheduled for weekday ${weekday}, today is ${new Date().getUTCDay()}. Skipping.`);
      return;
    }
  }

  const days = opts.days || (opts.scheduled && frequency === 'daily' ? 1 : 7);
  const cutoff = Date.now() - days * 86400000;

  const sessions = Object.entries(rawSessions || {})
    .map(([id, s]) => {
      if (!s || typeof s !== 'object') return null;
      return {
        ...s,
        sessionId: s.sessionId || id,
        roomCode: String(s.roomCode || '????').toUpperCase(),
        players: Object.values(s.players || {}).filter((p) => p && (p.name || p.id)),
        games: Object.values(s.games || {}).filter((g) => g && (g.gameId || g.gameName)),
        lobbyDurationSec:
          Number(s.lobbyDurationSec) ||
          (s.lastActiveAt && s.createdAt ? Math.max(0, Math.round((s.lastActiveAt - s.createdAt) / 1000)) : 0),
      };
    })
    .filter((s) => s && (s.createdAt || 0) >= cutoff)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;
  if (!gmailUser || !gmailPass) {
    throw new Error('Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables');
  }

  const recipients = (opts.to || emailCfg?.recipients || gmailUser).trim();
  const { subject, html, text } = buildEmail(sessions, days, includeIps);

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: gmailUser, pass: gmailPass },
  });

  await transporter.sendMail({
    from: `"Boardroom Arcade Ops" <${gmailUser}>`,
    to: recipients,
    subject,
    text,
    html,
  });

  console.log(`[Digest] Sent "${subject}" to ${recipients}`);
}

main().catch((err) => {
  console.error('[Digest Error]', err.message);
  process.exit(1);
});
