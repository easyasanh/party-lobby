import React, { useEffect, useMemo, useState } from 'react';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { onValue, ref, remove, set } from 'firebase/database';
import {
  Activity,
  BarChart3,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
} from 'lucide-react';
import { app, db, sanitizeForRtdb } from '../net/firebaseConfig';

const GH_PAT_KEY = 'ba_ops_gh_pat_v1';
const GEO_CACHE_KEY = 'ba_ops_geo_cache_v1';
const NOTRACK_KEY = 'ba_ops_notrack';
const GH_REPO = 'easyasanh/party-lobby';
const GH_WORKFLOW = 'email-digest.yml';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* Clean equirectangular continent silhouettes (viewBox 0 0 1000 500: x=(lon+180)/360*1000, y=(90-lat)/180*500) */
const WORLD_LAND_PATHS = [
  // North America
  'M 40,92 L 95,62 L 170,58 L 245,65 L 295,88 L 325,112 L 302,145 L 278,162 L 265,195 L 240,218 L 222,235 L 200,222 L 185,192 L 155,172 L 130,140 L 105,118 L 58,115 Z',
  // Greenland
  'M 340,36 L 415,28 L 435,58 L 395,95 L 352,85 Z',
  // South America
  'M 275,248 L 322,248 L 368,282 L 392,315 L 368,365 L 335,418 L 305,442 L 292,410 L 298,358 L 278,312 L 268,278 Z',
  // UK & Ireland
  'M 472,102 L 492,98 L 496,120 L 474,124 Z',
  // Europe
  'M 485,126 L 515,92 L 555,70 L 605,72 L 620,112 L 595,142 L 568,158 L 542,155 L 522,165 L 492,162 L 478,145 Z',
  // Africa
  'M 465,178 L 535,172 L 588,188 L 622,232 L 638,262 L 615,315 L 588,368 L 555,392 L 530,365 L 522,302 L 485,275 L 452,245 L 450,205 Z',
  // Madagascar
  'M 622,332 L 636,332 L 632,368 L 618,365 Z',
  // Asia
  'M 615,72 L 735,62 L 865,68 L 935,92 L 905,135 L 862,168 L 835,205 L 795,228 L 762,218 L 745,252 L 718,242 L 692,202 L 655,212 L 618,195 L 605,155 L 618,118 Z',
  // Japan
  'M 878,136 L 896,134 L 892,165 L 875,168 Z',
  // Indonesia / SE Asia Islands
  'M 782,258 L 845,264 L 868,278 L 818,282 L 775,274 Z',
  // Australia
  'M 812,322 L 882,315 L 922,345 L 912,395 L 858,402 L 812,382 L 802,352 Z',
  // New Zealand
  'M 952,398 L 972,388 L 966,422 L 946,426 Z',
];

function projectLonLat(lon, lat) {
  const x = ((Number(lon) + 180) / 360) * 1000;
  const y = ((90 - Number(lat)) / 180) * 500;
  return { x: Math.max(8, Math.min(992, x)), y: Math.max(8, Math.min(492, y)) };
}

function ConnectionsMap({ points, onFilterLocation }) {
  const [selectedKey, setSelectedKey] = useState(null);
  const activePin = points.find((p) => p.key === selectedKey) || points[0] || null;

  return (
    <div className="ops-card">
      <h3>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <MapPin size={16} /> Global Connections Map ({points.length} {points.length === 1 ? 'location' : 'locations'})
        </span>
        <span style={{ fontSize: '0.72rem', opacity: 0.75 }}>
          Mint = Live · Ochre = Historical · Click pin to inspect
        </span>
      </h3>

      <div
        style={{
          background: '#0d3129',
          border: '2.5px solid #111312',
          borderRadius: 4,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <svg viewBox="0 0 1000 500" style={{ width: '100%', height: 'auto', maxHeight: 340, display: 'block' }}>
          {/* Subtle graticule lines */}
          {[125, 250, 375].map((y) => (
            <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="rgba(244,235,217,0.09)" strokeWidth="1" />
          ))}
          {[200, 400, 500, 600, 800].map((x) => (
            <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="rgba(244,235,217,0.09)" strokeWidth="1" />
          ))}

          {/* Continents */}
          {WORLD_LAND_PATHS.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#246354"
              stroke="#111312"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          ))}

          {/* Connection Pins */}
          {points.map((pt) => {
            const { x, y } = projectLonLat(pt.lon, pt.lat);
            const r = Math.min(14, 6 + Math.sqrt(pt.count) * 2.2);
            const isSel = activePin?.key === pt.key;
            return (
              <g
                key={pt.key}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedKey(pt.key)}
              >
                {pt.live && (
                  <circle cx={x} cy={y} r={r + 7} fill="rgba(46,196,182,0.28)" />
                )}
                {isSel && (
                  <circle cx={x} cy={y} r={r + 4} fill="none" stroke="#f4ebd9" strokeWidth="2.5" />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill={pt.live ? '#2ec4b6' : '#e59f3c'}
                  stroke="#111312"
                  strokeWidth="2"
                />
                <title>
                  {`${pt.location} (${pt.count} connections)`}
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      {activePin ? (
        <div
          style={{
            marginTop: 10,
            padding: '10px 12px',
            background: '#ffffff',
            border: '2px solid #111312',
            borderRadius: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: '0.86rem',
          }}
        >
          <div>
            <strong>{activePin.location}</strong>{' '}
            <span style={{ opacity: 0.75 }}>
              ({activePin.count} connections · IPs: {activePin.ips.slice(0, 3).join(', ')}
              {activePin.ips.length > 3 ? ` +${activePin.ips.length - 3}` : ''})
            </span>
            {activePin.names.length > 0 && (
              <div style={{ fontSize: '0.8rem', opacity: 0.85, marginTop: 2 }}>
                Names: {activePin.names.slice(0, 8).join(', ')}
                {activePin.names.length > 8 ? ` +${activePin.names.length - 8}` : ''}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ops-btn"
              onClick={() => onFilterLocation(activePin.ips[0] || activePin.location)}
            >
              Filter Sessions
            </button>
            <a
              className="ops-btn primary"
              style={{ textDecoration: 'none' }}
              href={`https://www.google.com/maps?q=${activePin.lat},${activePin.lon}`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} /> Open in Maps
            </a>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 8, fontSize: '0.84rem', fontWeight: 600, opacity: 0.72 }}>
          Locations appear here automatically as hosts and players connect.
        </div>
      )}
    </div>
  );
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
  return new Date(ms).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function normalizeSessions(raw) {
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw)
    .map(([sessionId, s]) => {
      if (!s || typeof s !== 'object') return null;
      const players = Object.values(s.players || {})
        .filter((p) => p && (p.name || p.id))
        .sort((a, b) => (a.firstJoinedAt || 0) - (b.firstJoinedAt || 0));
      const games = Object.values(s.games || {})
        .filter((g) => g && (g.gameId || g.gameName))
        .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
      const events = Object.values(s.events || {}).sort((a, b) => (a.ts || 0) - (b.ts || 0));
      const lobbyDurationSec =
        Number(s.lobbyDurationSec) ||
        (s.lastActiveAt && s.createdAt
          ? Math.max(0, Math.round((s.lastActiveAt - s.createdAt) / 1000))
          : 0);
      return {
        ...s,
        sessionId: s.sessionId || sessionId,
        roomCode: String(s.roomCode || '????').toUpperCase(),
        players,
        games,
        events,
        scoreboard: Array.isArray(s.scoreboard) ? s.scoreboard : [],
        lobbyDurationSec,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function buildPlainDigest(sessions, rangeLabel, includeIps) {
  const uniquePlayers = new Set();
  const gameMap = new Map();
  let totalGames = 0;
  let totalSec = 0;
  sessions.forEach((s) => {
    s.players.forEach((p) => uniquePlayers.add((p.name || '').trim().toLowerCase()));
    s.games.forEach((g) => {
      totalGames += 1;
      totalSec += Number(g.durationSec) || 0;
      const key = g.gameName || g.gameId;
      const cur = gameMap.get(key) || { plays: 0, sec: 0 };
      cur.plays += 1;
      cur.sec += Number(g.durationSec) || 0;
      gameMap.set(key, cur);
    });
  });

  const lines = [
    `Boardroom Arcade Activity Report (${rangeLabel})`,
    `Generated: ${new Date().toLocaleString('en-GB')}`,
    '',
    `Lobbies: ${sessions.length}`,
    `Unique Players: ${uniquePlayers.size}`,
    `Games Played: ${totalGames}`,
    `Total Playtime: ${fmtDur(totalSec)}`,
    '',
    'Top Games:',
    ...[...gameMap.entries()]
      .sort((a, b) => b[1].plays - a[1].plays)
      .slice(0, 10)
      .map(([name, st]) => `- ${name}: ${st.plays} plays (${fmtDur(st.sec)} total)`),
    '',
    'Recent Lobbies:',
    ...sessions.slice(0, 15).map((s) => {
      const pList = s.players
        .map((p) => `${p.name}${includeIps && p.ip ? ` [${p.ip}]` : ''}`)
        .join(', ');
      const gList = s.games.map((g) => g.gameName || g.gameId).join(', ');
      return `- Room ${s.roomCode} (${fmtDate(s.createdAt)}, ${fmtDur(s.lobbyDurationSec)})${
        includeIps && s.hostIp ? ` [Host ${s.hostIp}]` : ''
      } | Players: ${pList || 'none'} | Games: ${gList || 'none'}`;
    }),
  ];
  return lines.join('\n');
}

const OPS_CSS = `
.ops-page {
  min-height: 100vh;
  background-color: #14453a;
  background-image: radial-gradient(rgba(0, 0, 0, 0.22) 1.25px, transparent 1.25px);
  background-size: 16px 16px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
  padding: 18px 20px 40px;
  box-sizing: border-box;
}
.ops-wrap { max-width: 1360px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
.ops-bar {
  background: #0d3129;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 14px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.ops-brand { display: flex; align-items: center; gap: 10px; }
.ops-title {
  margin: 0;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.3rem;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
.ops-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border: 2px solid #111312;
  border-radius: 4px;
  font-size: 0.74rem;
  font-weight: 900;
  text-transform: uppercase;
  background: #e59f3c;
  color: #111312;
}
.ops-pill.live { background: #2ec4b6; }
.ops-pill.done { background: #c6ebd8; }
.ops-pill.exit { background: #f5d5a7; }
.ops-pill.abandoned { background: #d64545; color: #f4ebd9; }
.ops-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  padding: 7px 13px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 0.82rem;
  text-transform: uppercase;
  cursor: pointer;
}
.ops-btn.primary { background: #e59f3c; }
.ops-btn.mint { background: #2ec4b6; }
.ops-btn.active { background: #e59f3c; }
.ops-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.ops-tabs { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.ops-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.ops-input, .ops-select {
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  padding: 8px 11px;
  font-family: 'Outfit', sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
}
.ops-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
}
.ops-kpi {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 13px 15px;
}
.ops-kpi-val {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.75rem;
  color: #14453a;
  line-height: 1.1;
}
.ops-kpi-lbl {
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.75;
  margin-top: 4px;
}
.ops-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
@media (max-width: 900px) {
  .ops-grid-2 { grid-template-columns: 1fr; }
}
.ops-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 15px 16px;
}
.ops-card h3 {
  margin: 0 0 12px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 0.98rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #14453a;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ops-table-wrap { width: 100%; overflow-x: auto; }
.ops-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
.ops-table th, .ops-table td {
  text-align: left;
  padding: 7px 9px;
  border-bottom: 1.5px solid rgba(17, 19, 18, 0.14);
}
.ops-table th {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  background: rgba(20, 69, 58, 0.1);
}
.ops-live-banner {
  background: #0d3129;
  border: 3px solid #2ec4b6;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 11px 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.ops-session-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  overflow: hidden;
  margin-bottom: 12px;
}
.ops-session-head {
  background: #0d3129;
  color: #f4ebd9;
  padding: 11px 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  cursor: pointer;
}
.ops-session-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 14px; }
.ops-login-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.ops-login-box {
  width: 100%;
  max-width: 420px;
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 6px 6px 0 #111312;
  padding: 24px 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ops-field { display: flex; flex-direction: column; gap: 4px; }
.ops-field label {
  font-size: 0.76rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.ops-code {
  background: #111312;
  color: #2ec4b6;
  padding: 10px 12px;
  border-radius: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.78rem;
  overflow-x: auto;
  white-space: pre;
}
`;

export default function OpsDashboard() {
  const auth = useMemo(() => getAuth(app), []);
  const [user, setUser] = useState(undefined);
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [rawSessions, setRawSessions] = useState(null);
  const [dbError, setDbError] = useState('');
  const [tab, setTab] = useState('overview');
  const [rangeDays, setRangeDays] = useState(7);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});
  const [showEvents, setShowEvents] = useState({});

  // Email config synced with Firebase `admin_telemetry/config/email`
  const [emailCfg, setEmailCfg] = useState({
    frequency: 'weekly',
    weekday: 1,
    recipients: '',
    includeIps: true,
  });
  const [cfgSaved, setCfgSaved] = useState('');
  const [ghPat, setGhPat] = useState(() => {
    try {
      return localStorage.getItem(GH_PAT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [sendStatus, setSendStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ignoreThisBrowser, setIgnoreThisBrowser] = useState(() => {
    try {
      return localStorage.getItem(NOTRACK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [geoCache, setGeoCache] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(GEO_CACHE_KEY) || '{}') || {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      if (err?.message) setAuthError(err.message);
    });
    return onAuthStateChanged(auth, (u) => {
      setUser(u || null);
      if (u?.email) {
        setEmailCfg((prev) => (prev.recipients ? prev : { ...prev, recipients: u.email }));
      }
    });
  }, [auth]);

  useEffect(() => {
    if (!user) {
      setRawSessions(null);
      setDbError('');
      return undefined;
    }
    const u1 = onValue(
      ref(db, 'admin_telemetry/sessions'),
      (snap) => {
        setDbError('');
        setRawSessions(snap.val() || {});
      },
      (err) => {
        setDbError(err?.message || 'Permission denied');
      }
    );
    const u2 = onValue(
      ref(db, 'admin_telemetry/config/email'),
      (snap) => {
        const val = snap.val();
        if (val && typeof val === 'object') {
          setEmailCfg((prev) => ({
            frequency: val.frequency || prev.frequency,
            weekday: Number.isInteger(val.weekday) ? val.weekday : prev.weekday,
            recipients: typeof val.recipients === 'string' ? val.recipients : prev.recipients,
            includeIps: val.includeIps !== false,
          }));
        }
      },
      () => {}
    );
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const allSessions = useMemo(() => normalizeSessions(rawSessions), [rawSessions]);

  // Retroactively enrich any stored IPs that don't yet have lat/lon/location
  useEffect(() => {
    if (!user || allSessions.length === 0) return;
    const missingIps = new Set();
    allSessions.forEach((s) => {
      if (s.hostIp && (!s.hostLocation || s.hostLat == null) && !geoCache[s.hostIp]) {
        missingIps.add(s.hostIp);
      }
      s.players.forEach((p) => {
        if (p.ip && (!p.location || p.lat == null) && !geoCache[p.ip]) {
          missingIps.add(p.ip);
        }
      });
    });
    if (missingIps.size === 0) return;

    let cancelled = false;
    (async () => {
      const updates = {};
      for (const ip of [...missingIps].slice(0, 15)) {
        try {
          const res = await fetch(`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`);
          if (!res.ok) continue;
          const d = await res.json();
          const parts = [d.city, d.region !== d.city ? d.region : '', d.country_code || d.country].filter(Boolean);
          const lat = Number(d.latitude);
          const lon = Number(d.longitude);
          updates[ip] = {
            location: parts.join(', ') || ip,
            lat: Number.isFinite(lat) ? lat : null,
            lon: Number.isFinite(lon) ? lon : null,
          };
        } catch {
          // ignore
        }
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setGeoCache((prev) => {
          const next = { ...prev, ...updates };
          try {
            localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, allSessions, geoCache]);

  const toggleIgnoreThisBrowser = () => {
    setIgnoreThisBrowser((prev) => {
      const next = !prev;
      try {
        if (next) localStorage.setItem(NOTRACK_KEY, '1');
        else localStorage.removeItem(NOTRACK_KEY);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleDeleteSession = async (e, sessionId, roomCode) => {
    e.stopPropagation();
    if (!window.confirm(`Delete session ${roomCode} from analytics permanently?`)) return;
    try {
      await remove(ref(db, `admin_telemetry/sessions/${sessionId}`));
    } catch (err) {
      setDbError(err?.message || 'Delete failed');
    }
  };

  const resolveGeo = (ip, loc, lat, lon) => {
    const cached = ip ? geoCache[ip] : null;
    return {
      ip: ip || '',
      location: loc || cached?.location || '',
      lat: lat != null ? Number(lat) : cached?.lat ?? null,
      lon: lon != null ? Number(lon) : cached?.lon ?? null,
    };
  };

  const renderIpCell = (ip, loc, lat, lon) => {
    const g = resolveGeo(ip, loc, lat, lon);
    if (!g.ip && !g.location) return '-';
    const href =
      g.lat != null && g.lon != null
        ? `https://www.google.com/maps?q=${g.lat},${g.lon}`
        : `https://ipinfo.io/${encodeURIComponent(g.ip)}`;
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        style={{ color: '#14453a', fontWeight: 800, textDecoration: 'underline' }}
        title={g.ip || g.location}
      >
        {g.location || g.ip}
        {g.location && g.ip ? (
          <span style={{ display: 'block', fontSize: '0.74rem', opacity: 0.72, fontWeight: 600 }}>{g.ip}</span>
        ) : null}
      </a>
    );
  };

  const filteredSessions = useMemo(() => {
    const cutoff = rangeDays > 0 ? Date.now() - rangeDays * 86400000 : 0;
    const q = search.trim().toLowerCase();
    return allSessions.filter((s) => {
      if (cutoff && (s.createdAt || 0) < cutoff) return false;
      if (!q) return true;
      return JSON.stringify(s).toLowerCase().includes(q);
    });
  }, [allSessions, rangeDays, search]);

  const liveSessions = useMemo(() => allSessions.filter((s) => s.hostOnline), [allSessions]);

  const metrics = useMemo(() => {
    const uniquePlayers = new Set();
    const playerStats = new Map();
    const gameStats = new Map();
    const dayBuckets = new Map();
    const hourBuckets = Array(24).fill(0);
    const osCounts = new Map();
    const langCounts = { en: 0, fr: 0 };

    let totalGames = 0;
    let completedGames = 0;
    let totalGameSec = 0;
    let totalLobbySec = 0;

    filteredSessions.forEach((s) => {
      totalLobbySec += s.lobbyDurationSec || 0;
      const d = s.createdAt ? new Date(s.createdAt) : null;
      if (d) {
        const dayKey = d.toISOString().slice(0, 10);
        const cur = dayBuckets.get(dayKey) || { date: dayKey, lobbies: 0, games: 0 };
        cur.lobbies += 1;
        cur.games += s.games.length;
        dayBuckets.set(dayKey, cur);
        hourBuckets[d.getHours()] += 1;
      }

      const hostOs = String(s.device || 'Other').split('/')[0].trim();
      osCounts.set(hostOs, (osCounts.get(hostOs) || 0) + 1);
      if (s.hostLang === 'fr') langCounts.fr += 1;
      else langCounts.en += 1;

      s.players.forEach((p) => {
        const key = (p.name || '').trim().toLowerCase();
        if (!key) return;
        uniquePlayers.add(key);
        const cur = playerStats.get(key) || {
          name: p.name,
          sessions: 0,
          totalSec: 0,
          wins: 0,
          lastSeen: 0,
          lastIp: '',
          lastLocation: '',
          lastLat: null,
          lastLon: null,
          lastDevice: '',
        };
        cur.sessions += 1;
        cur.totalSec += Number(p.totalConnectedSec) || 0;
        if ((p.lastSeenAt || p.firstJoinedAt || 0) >= cur.lastSeen) {
          cur.lastSeen = p.lastSeenAt || p.firstJoinedAt || 0;
          if (p.ip) cur.lastIp = p.ip;
          if (p.location) cur.lastLocation = p.location;
          if (p.lat != null) cur.lastLat = p.lat;
          if (p.lon != null) cur.lastLon = p.lon;
          if (p.device) cur.lastDevice = p.device;
        }
        playerStats.set(key, cur);

        if (p.device) {
          const pOs = String(p.device).split('/')[0].trim();
          osCounts.set(pOs, (osCounts.get(pOs) || 0) + 1);
        }
        if (p.lang === 'fr') langCounts.fr += 1;
        else langCounts.en += 1;
      });

      s.games.forEach((g) => {
        totalGames += 1;
        if (g.status === 'completed') completedGames += 1;
        const dur = Number(g.durationSec) || 0;
        totalGameSec += dur;
        const gName = g.gameName || g.gameId || 'Unknown';
        const cur = gameStats.get(gName) || { name: gName, plays: 0, completed: 0, totalSec: 0 };
        cur.plays += 1;
        if (g.status === 'completed') cur.completed += 1;
        cur.totalSec += dur;
        gameStats.set(gName, cur);

        (g.scores || []).forEach((sc) => {
          if (sc?.win && sc?.name) {
            const pk = sc.name.trim().toLowerCase();
            const ps = playerStats.get(pk);
            if (ps) ps.wins += 1;
          }
        });
      });
    });

    const days = [...dayBuckets.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
    const gamesRanked = [...gameStats.values()].sort((a, b) => b.plays - a.plays);
    const playersRanked = [...playerStats.values()].sort((a, b) => b.sessions - a.sessions || b.totalSec - a.totalSec);
    const osRanked = [...osCounts.entries()].sort((a, b) => b[1] - a[1]);

    // Build clustered map pins from hosts and players
    const pinMap = new Map();
    const addPin = (ip, loc, lat, lon, live, name) => {
      const g = resolveGeo(ip, loc, lat, lon);
      if (g.lat == null || g.lon == null) return;
      const key = `${Math.round(g.lat * 2) / 2},${Math.round(g.lon * 2) / 2}`;
      const cur = pinMap.get(key) || {
        key,
        lat: g.lat,
        lon: g.lon,
        location: g.location || `${g.lat.toFixed(1)}, ${g.lon.toFixed(1)}`,
        count: 0,
        live: false,
        ips: new Set(),
        names: new Set(),
      };
      cur.count += 1;
      if (live) cur.live = true;
      if (g.ip) cur.ips.add(g.ip);
      if (name) cur.names.add(name);
      pinMap.set(key, cur);
    };

    filteredSessions.forEach((s) => {
      if (s.hostIp || s.hostLat != null) {
        addPin(s.hostIp, s.hostLocation, s.hostLat, s.hostLon, s.hostOnline, `Host (${s.roomCode})`);
      }
      s.players.forEach((p) => {
        if (p.ip || p.lat != null) {
          addPin(p.ip, p.location, p.lat, p.lon, p.connected, p.name);
        }
      });
    });

    const mapPoints = [...pinMap.values()]
      .map((p) => ({ ...p, ips: [...p.ips], names: [...p.names] }))
      .sort((a, b) => b.count - a.count);

    return {
      uniquePlayersCount: uniquePlayers.size,
      totalGames,
      completedGames,
      completionRate: totalGames > 0 ? Math.round((completedGames / totalGames) * 100) : 0,
      totalGameSec,
      avgLobbySec: filteredSessions.length > 0 ? Math.round(totalLobbySec / filteredSessions.length) : 0,
      days,
      hourBuckets,
      gamesRanked,
      playersRanked,
      osRanked,
      langCounts,
      mapPoints,
    };
  }, [filteredSessions, geoCache]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthBusy(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirErr) {
          setAuthError(redirErr?.message || 'Google sign-in failed');
        }
      } else {
        setAuthError(err?.message || 'Google sign-in failed');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, emailInput.trim(), passInput);
    } catch (err) {
      setAuthError(err?.message || 'Sign-in failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveEmailCfg = async () => {
    setCfgSaved('');
    try {
      await set(
        ref(db, 'admin_telemetry/config/email'),
        sanitizeForRtdb({
          ...emailCfg,
          updatedAt: Date.now(),
          updatedBy: user?.email || 'admin',
        })
      );
      setCfgSaved('Saved! Cloud schedule will use these settings.');
    } catch (err) {
      setCfgSaved(`Error: ${err?.message || 'Could not save'}`);
    }
  };

  const handleSavePat = (val) => {
    setGhPat(val);
    try {
      if (val.trim()) localStorage.setItem(GH_PAT_KEY, val.trim());
      else localStorage.removeItem(GH_PAT_KEY);
    } catch {
      // ignore
    }
  };

  const handleTriggerEmailWorkflow = async () => {
    if (!ghPat.trim()) {
      setSendStatus('Paste your GitHub token first, or use Copy Report / Mail App below.');
      return;
    }
    setSending(true);
    setSendStatus('');
    try {
      const res = await fetch(
        `https://api.github.com/repos/${GH_REPO}/actions/workflows/${GH_WORKFLOW}/dispatches`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${ghPat.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ref: 'main',
            inputs: {
              days: String(rangeDays > 0 ? rangeDays : 30),
              to: emailCfg.recipients.trim() || user?.email || '',
            },
          }),
        }
      );
      if (res.status === 204) {
        setSendStatus('Triggered! GitHub Actions is emailing your report now (arrives in ~30s).');
      } else {
        const txt = await res.text();
        setSendStatus(`GitHub API error (${res.status}): ${txt.slice(0, 140)}`);
      }
    } catch (err) {
      setSendStatus(`Network error: ${err?.message || 'failed'}`);
    } finally {
      setSending(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredSessions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boardroom-arcade-telemetry-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [
      ['SessionId', 'RoomCode', 'Created', 'DurationSec', 'HostDevice', 'HostIP', 'PlayersCount', 'PlayerNames', 'GamesCount', 'GamesPlayed'],
      ...filteredSessions.map((s) => [
        s.sessionId,
        s.roomCode,
        s.createdIso || '',
        s.lobbyDurationSec,
        s.device || '',
        s.hostIp || '',
        s.players.length,
        s.players.map((p) => p.name).join(' | '),
        s.games.length,
        s.games.map((g) => g.gameName || g.gameId).join(' | '),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boardroom-arcade-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rangeLabel = rangeDays === 1 ? 'Last 24 Hours' : rangeDays === 7 ? 'Last 7 Days' : rangeDays === 30 ? 'Last 30 Days' : 'All Time';

  const handleCopyDigest = async () => {
    const txt = buildPlainDigest(filteredSessions, rangeLabel, emailCfg.includeIps);
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleMailtoDigest = () => {
    const subj = encodeURIComponent(`Boardroom Arcade Activity Report (${rangeLabel})`);
    const body = encodeURIComponent(buildPlainDigest(filteredSessions, rangeLabel, emailCfg.includeIps));
    const to = encodeURIComponent(emailCfg.recipients.trim() || user?.email || '');
    window.location.href = `mailto:${to}?subject=${subj}&body=${body}`;
  };

  /* Loading auth state */
  if (user === undefined) {
    return (
      <div className="ops-page">
        <style>{OPS_CSS}</style>
        <div className="ops-login-wrap">
          <div className="ops-pill">Checking session...</div>
        </div>
      </div>
    );
  }

  /* Login Gate */
  if (!user) {
    return (
      <div className="ops-page">
        <style>{OPS_CSS}</style>
        <div className="ops-login-wrap">
          <div className="ops-login-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={20} color="#14453a" />
              <span className="ops-pill">Private Ops</span>
            </div>
            <h1 className="ops-title" style={{ color: '#111312' }}>
              Boardroom Arcade Analytics
            </h1>
            <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600, opacity: 0.8 }}>
              Sign in with your authorized admin account to view live telemetry.
            </p>

            <button
              type="button"
              className="ops-btn primary"
              style={{ justifyContent: 'center', padding: '11px 14px' }}
              disabled={authBusy}
              onClick={handleGoogleLogin}
            >
              <ShieldCheck size={16} /> Sign in with Google
            </button>

            <div style={{ textAlign: 'center', fontSize: '0.78rem', fontWeight: 800, opacity: 0.6 }}>
              OR EMAIL &amp; PASSWORD
            </div>

            <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="ops-field">
                <label htmlFor="ops-email">Email</label>
                <input
                  id="ops-email"
                  type="email"
                  className="ops-input"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                />
              </div>
              <div className="ops-field">
                <label htmlFor="ops-pass">Password</label>
                <input
                  id="ops-pass"
                  type="password"
                  className="ops-input"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="ops-btn"
                style={{ justifyContent: 'center', padding: '10px 14px' }}
                disabled={authBusy}
              >
                Sign In
              </button>
            </form>

            {authError && (
              <div style={{ color: '#d64545', fontWeight: 800, fontSize: '0.84rem' }}>{authError}</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* Authenticated Dashboard */
  const maxDayGames = Math.max(1, ...metrics.days.map((d) => Math.max(d.lobbies, d.games)));
  const maxHour = Math.max(1, ...metrics.hourBuckets);
  const maxGamePlays = Math.max(1, ...(metrics.gamesRanked.map((g) => g.plays)));

  return (
    <div className="ops-page">
      <style>{OPS_CSS}</style>
      <div className="ops-wrap">
        {/* Top Bar */}
        <div className="ops-bar">
          <div className="ops-brand">
            <BarChart3 size={22} color="#e59f3c" />
            <div>
              <h1 className="ops-title">Boardroom Arcade Ops</h1>
              <div style={{ fontSize: '0.78rem', opacity: 0.8 }}>
                Signed in as {user.email || user.uid}
              </div>
            </div>
          </div>

          <div className="ops-tabs">
            <button
              type="button"
              className={`ops-btn ${tab === 'overview' ? 'active' : ''}`}
              onClick={() => setTab('overview')}
            >
              <BarChart3 size={15} /> Overview
            </button>
            <button
              type="button"
              className={`ops-btn ${tab === 'sessions' ? 'active' : ''}`}
              onClick={() => setTab('sessions')}
            >
              <Activity size={15} /> Sessions ({filteredSessions.length})
            </button>
            <button
              type="button"
              className={`ops-btn ${tab === 'email' ? 'active' : ''}`}
              onClick={() => setTab('email')}
            >
              <Mail size={15} /> Email Reports
            </button>
            <button
              type="button"
              className={`ops-btn ${ignoreThisBrowser ? 'mint' : ''}`}
              onClick={toggleIgnoreThisBrowser}
              title="Exclude this browser from being counted in analytics when you test"
            >
              {ignoreThisBrowser ? <EyeOff size={15} /> : <Eye size={15} />}
              {ignoreThisBrowser ? 'Browser Ignored' : 'Tracking On'}
            </button>
            <button type="button" className="ops-btn" onClick={() => signOut(auth)}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>

        {/* Permission Denied helper if RTDB rule isn't set for this email yet */}
        {dbError && (
          <div className="ops-card" style={{ borderColor: '#d64545' }}>
            <h3 style={{ color: '#d64545' }}>Firebase Read Rule Needed</h3>
            <p style={{ margin: '0 0 10px', fontSize: '0.9rem', fontWeight: 600 }}>
              Signed in as <strong>{user.email}</strong>, but Firebase RTDB returned: <code>{dbError}</code>.
              In Firebase Console -&gt; Realtime Database -&gt; Rules, update <code>admin_telemetry</code> to allow your email to read:
            </p>
            <div className="ops-code">{`"admin_telemetry": {
  ".read": "auth != null && auth.token.email == '${user.email || 'YOUR_EMAIL'}'",
  ".write": "auth != null && auth.token.email == '${user.email || 'YOUR_EMAIL'}'",
  "sessions": {
    "$sessionId": {
      ".write": true
    }
  }
}`}</div>
          </div>
        )}

        {/* Live Lobbies Banner */}
        {liveSessions.length > 0 && (
          <div className="ops-live-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="ops-pill live">LIVE NOW ({liveSessions.length})</span>
              {liveSessions.map((ls) => (
                <span key={ls.sessionId} style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                  Room {ls.roomCode} ({ls.players.filter((p) => p.connected).length} online
                  {ls.hostIp ? `, ${ls.hostIp}` : ''})
                </span>
              ))}
            </div>
            <button
              type="button"
              className="ops-btn mint"
              onClick={() => {
                setTab('sessions');
                setSearch(liveSessions[0].roomCode);
              }}
            >
              Inspect Live
            </button>
          </div>
        )}

        {/* Global Filters Row */}
        <div className="ops-controls">
          <div className="ops-tabs">
            {[
              [1, '24h'],
              [7, '7d'],
              [30, '30d'],
              [0, 'All Time'],
            ].map(([d, label]) => (
              <button
                key={d}
                type="button"
                className={`ops-btn ${rangeDays === d ? 'active' : ''}`}
                onClick={() => setRangeDays(d)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="search"
              className="ops-input"
              aria-label="Filter by room, player, game, or IP"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 230 }}
            />
            <button type="button" className="ops-btn" onClick={handleExportCsv}>
              <Download size={14} /> CSV
            </button>
            <button type="button" className="ops-btn" onClick={handleExportJson}>
              <Download size={14} /> JSON
            </button>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <>
            <div className="ops-kpis">
              <div className="ops-kpi">
                <div className="ops-kpi-val">{filteredSessions.length}</div>
                <div className="ops-kpi-lbl">Lobbies ({rangeLabel})</div>
              </div>
              <div className="ops-kpi">
                <div className="ops-kpi-val">{liveSessions.length}</div>
                <div className="ops-kpi-lbl">Live Right Now</div>
              </div>
              <div className="ops-kpi">
                <div className="ops-kpi-val">{metrics.uniquePlayersCount}</div>
                <div className="ops-kpi-lbl">Unique Player Names</div>
              </div>
              <div className="ops-kpi">
                <div className="ops-kpi-val">{metrics.totalGames}</div>
                <div className="ops-kpi-lbl">Games Launched</div>
              </div>
              <div className="ops-kpi">
                <div className="ops-kpi-val">{fmtDur(metrics.totalGameSec)}</div>
                <div className="ops-kpi-lbl">Total Game Time</div>
              </div>
              <div className="ops-kpi">
                <div className="ops-kpi-val">{metrics.completionRate}%</div>
                <div className="ops-kpi-lbl">Game Completion Rate</div>
              </div>
            </div>

            <ConnectionsMap
              points={metrics.mapPoints}
              onFilterLocation={(q) => {
                setSearch(q);
                setTab('sessions');
              }}
            />

            <div className="ops-grid-2">
              {/* Chart 1: Activity Over Time */}
              <div className="ops-card">
                <h3>
                  <span>Activity Over Time (Last 14 Active Days)</span>
                  <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>Pine = Lobbies · Ochre = Games</span>
                </h3>
                {metrics.days.length === 0 ? (
                  <div style={{ opacity: 0.65, fontWeight: 700 }}>No activity in this range yet.</div>
                ) : (
                  <svg viewBox="0 0 560 190" style={{ width: '100%', height: 190 }}>
                    {metrics.days.map((d, i) => {
                      const slot = 540 / Math.max(1, metrics.days.length);
                      const x = 14 + i * slot;
                      const bw = Math.min(18, slot * 0.36);
                      const hLob = Math.max(4, (d.lobbies / maxDayGames) * 135);
                      const hGam = Math.max(4, (d.games / maxDayGames) * 135);
                      return (
                        <g key={d.date}>
                          <rect
                            x={x}
                            y={155 - hLob}
                            width={bw}
                            height={hLob}
                            fill="#14453a"
                            stroke="#111312"
                            strokeWidth="1.5"
                          />
                          <rect
                            x={x + bw + 2}
                            y={155 - hGam}
                            width={bw}
                            height={hGam}
                            fill="#e59f3c"
                            stroke="#111312"
                            strokeWidth="1.5"
                          />
                          <text
                            x={x + bw}
                            y={176}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="800"
                            fill="#111312"
                          >
                            {d.date.slice(5)}
                          </text>
                        </g>
                      );
                    })}
                    <line x1="10" y1="156" x2="554" y2="156" stroke="#111312" strokeWidth="2" />
                  </svg>
                )}
              </div>

              {/* Chart 2: Peak Play Hours */}
              <div className="ops-card">
                <h3>
                  <span>Peak Play Hours (Local Time)</span>
                  <Clock size={16} />
                </h3>
                <svg viewBox="0 0 560 190" style={{ width: '100%', height: 190 }}>
                  {metrics.hourBuckets.map((count, hr) => {
                    const x = 14 + hr * 22.5;
                    const h = count > 0 ? Math.max(6, (count / maxHour) * 135) : 2;
                    return (
                      <g key={hr}>
                        <rect
                          x={x}
                          y={155 - h}
                          width={16}
                          height={h}
                          fill={count > 0 ? '#2ec4b6' : 'rgba(17,19,18,0.12)'}
                          stroke="#111312"
                          strokeWidth={count > 0 ? '1.5' : '0.5'}
                        />
                        {hr % 3 === 0 && (
                          <text x={x + 8} y={176} textAnchor="middle" fontSize="10" fontWeight="800" fill="#111312">
                            {String(hr).padStart(2, '0')}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  <line x1="10" y1="156" x2="554" y2="156" stroke="#111312" strokeWidth="2" />
                </svg>
              </div>

              {/* Chart 3: Game Popularity */}
              <div className="ops-card">
                <h3>
                  <span>Game Popularity &amp; Duration</span>
                  <span>{metrics.gamesRanked.length} games</span>
                </h3>
                {metrics.gamesRanked.length === 0 ? (
                  <div style={{ opacity: 0.65, fontWeight: 700 }}>No games recorded in this range.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {metrics.gamesRanked.slice(0, 10).map((g) => {
                      const pct = Math.max(6, Math.round((g.plays / maxGamePlays) * 100));
                      const avg = Math.round(g.totalSec / Math.max(1, g.plays));
                      const comp = Math.round((g.completed / Math.max(1, g.plays)) * 100);
                      return (
                        <div key={g.name}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.84rem',
                              fontWeight: 800,
                              marginBottom: 3,
                            }}
                          >
                            <span>{g.name}</span>
                            <span>
                              {g.plays} plays · avg {fmtDur(avg)} · {comp}% done
                            </span>
                          </div>
                          <div
                            style={{
                              height: 12,
                              background: 'rgba(17,19,18,0.1)',
                              border: '1.5px solid #111312',
                              borderRadius: 3,
                              overflow: 'hidden',
                            }}
                          >
                            <div style={{ width: `${pct}%`, height: '100%', background: '#14453a' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Chart 4: Devices & Languages + Top Players */}
              <div className="ops-card">
                <h3>
                  <span>Top Players &amp; Devices</span>
                  <Users size={16} />
                </h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  <span className="ops-pill">EN: {metrics.langCounts.en}</span>
                  <span className="ops-pill live">FR: {metrics.langCounts.fr}</span>
                  {metrics.osRanked.slice(0, 5).map(([os, n]) => (
                    <span key={os} className="ops-pill done">
                      {os}: {n}
                    </span>
                  ))}
                </div>
                <div className="ops-table-wrap">
                  <table className="ops-table">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>Sessions</th>
                        <th>Time</th>
                        <th>Wins</th>
                        <th>Location / IP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.playersRanked.slice(0, 8).map((p) => (
                        <tr key={p.name}>
                          <td>
                            <strong>{p.name}</strong>
                          </td>
                          <td>{p.sessions}</td>
                          <td>{fmtDur(p.totalSec)}</td>
                          <td>{p.wins}</td>
                          <td>{renderIpCell(p.lastIp, p.lastLocation, p.lastLat, p.lastLon)}</td>
                        </tr>
                      ))}
                      {metrics.playersRanked.length === 0 && (
                        <tr>
                          <td colSpan={5}>No players yet</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* SESSIONS EXPLORER TAB */}
        {tab === 'sessions' && (
          <div>
            {filteredSessions.length === 0 && (
              <div className="ops-card">No sessions match your current filters.</div>
            )}
            {filteredSessions.map((s) => {
              const isOpen = Boolean(expanded[s.sessionId]);
              const eventsOpen = Boolean(showEvents[s.sessionId]);
              return (
                <div key={s.sessionId} className="ops-session-card">
                  <div
                    className="ops-session-head"
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [s.sessionId]: !prev[s.sessionId] }))
                    }
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      <span className={`ops-pill ${s.hostOnline ? 'live' : ''}`}>
                        {s.hostOnline ? 'LIVE' : 'ENDED'}
                      </span>
                      <strong style={{ fontSize: '1.05rem' }}>Room {s.roomCode}</strong>
                      <span style={{ fontSize: '0.84rem', opacity: 0.85 }}>
                        {s.players.length} players · {s.games.length} games
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', fontWeight: 700, opacity: 0.95 }}>
                      <span>
                        {fmtDate(s.createdAt)} · {fmtDur(s.lobbyDurationSec)} · {s.device || '-'}
                        {s.hostIp
                          ? ` · ${resolveGeo(s.hostIp, s.hostLocation, s.hostLat, s.hostLon).location || s.hostIp}`
                          : ''}
                      </span>
                      <button
                        type="button"
                        className="ops-btn"
                        style={{ padding: '4px 8px', background: '#d64545', color: '#f4ebd9' }}
                        title="Delete session"
                        onClick={(e) => handleDeleteSession(e, s.sessionId, s.roomCode)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="ops-session-body">
                      <div>
                        <strong>Players ({s.players.length})</strong>
                        <div className="ops-table-wrap" style={{ marginTop: 6 }}>
                          <table className="ops-table">
                            <thead>
                              <tr>
                                <th>Name</th>
                                <th>Location / IP</th>
                                <th>Device</th>
                                <th>Joined</th>
                                <th>Connected Time</th>
                                <th>Status</th>
                                <th>Joins</th>
                              </tr>
                            </thead>
                            <tbody>
                              {s.players.map((p) => (
                                <tr key={p.id || p.name}>
                                  <td>
                                    <strong>{p.name}</strong>
                                  </td>
                                  <td>{renderIpCell(p.ip, p.location, p.lat, p.lon)}</td>
                                  <td>{p.device || '-'}</td>
                                  <td>{fmtDate(p.firstJoinedAt)}</td>
                                  <td>{fmtDur(p.totalConnectedSec)}</td>
                                  <td>{p.connected ? 'Online' : p.kicked ? 'Kicked' : 'Left'}</td>
                                  <td>{p.joinCount || 1}</td>
                                </tr>
                              ))}
                              {s.players.length === 0 && (
                                <tr>
                                  <td colSpan={7}>No players joined</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div>
                        <strong>Games Played ({s.games.length})</strong>
                        <div className="ops-table-wrap" style={{ marginTop: 6 }}>
                          <table className="ops-table">
                            <thead>
                              <tr>
                                <th>Game</th>
                                <th>Status</th>
                                <th>Started</th>
                                <th>Duration</th>
                                <th>Scores</th>
                              </tr>
                            </thead>
                            <tbody>
                              {s.games.map((g, idx) => (
                                <tr key={g.playId || idx}>
                                  <td>
                                    <strong>{g.gameName || g.gameId}</strong>
                                  </td>
                                  <td>
                                    <span
                                      className={`ops-pill ${
                                        g.status === 'completed'
                                          ? 'done'
                                          : g.status === 'abandoned'
                                          ? 'abandoned'
                                          : 'exit'
                                      }`}
                                    >
                                      {g.status || 'unknown'}
                                    </span>
                                  </td>
                                  <td>{fmtDate(g.startedAt)}</td>
                                  <td>{fmtDur(g.durationSec)}</td>
                                  <td>
                                    {Array.isArray(g.scores) && g.scores.length > 0
                                      ? g.scores
                                          .map((sc) => `${sc.name}: ${sc.points}${sc.win ? ' (WIN)' : ''}`)
                                          .join(' · ')
                                      : '-'}
                                  </td>
                                </tr>
                              ))}
                              {s.games.length === 0 && (
                                <tr>
                                  <td colSpan={5}>No games launched</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {s.events.length > 0 && (
                        <div>
                          <button
                            type="button"
                            className="ops-btn"
                            onClick={() =>
                              setShowEvents((prev) => ({
                                ...prev,
                                [s.sessionId]: !prev[s.sessionId],
                              }))
                            }
                          >
                            {eventsOpen ? 'Hide' : 'Show'} Raw Event Timeline ({s.events.length})
                          </button>
                          {eventsOpen && (
                            <div className="ops-code" style={{ marginTop: 8, maxHeight: 220, overflowY: 'auto' }}>
                              {s.events
                                .map((ev) => `${fmtDate(ev.ts)}  [${ev.type}]  ${JSON.stringify(ev)}`)
                                .join('\n')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* EMAIL REPORTS TAB */}
        {tab === 'email' && (
          <div className="ops-grid-2">
            {/* Scheduled Digest Settings */}
            <div className="ops-card">
              <h3>
                <span>Automated Digest Schedule (GitHub Actions)</span>
                <Mail size={16} />
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="ops-field">
                  <label htmlFor="cfg-freq">Frequency</label>
                  <select
                    id="cfg-freq"
                    className="ops-select"
                    value={emailCfg.frequency}
                    onChange={(e) => setEmailCfg((p) => ({ ...p, frequency: e.target.value }))}
                  >
                    <option value="off">Off</option>
                    <option value="daily">Daily (08:00 UTC)</option>
                    <option value="weekly">Weekly (08:00 UTC)</option>
                  </select>
                </div>

                {emailCfg.frequency === 'weekly' && (
                  <div className="ops-field">
                    <label htmlFor="cfg-day">Day of Week</label>
                    <select
                      id="cfg-day"
                      className="ops-select"
                      value={emailCfg.weekday}
                      onChange={(e) => setEmailCfg((p) => ({ ...p, weekday: Number(e.target.value) }))}
                    >
                      {WEEKDAYS.map((day, idx) => (
                        <option key={day} value={idx}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="ops-field">
                  <label htmlFor="cfg-to">Recipient Email(s)</label>
                  <input
                    id="cfg-to"
                    type="text"
                    className="ops-input"
                    value={emailCfg.recipients}
                    onChange={(e) => setEmailCfg((p) => ({ ...p, recipients: e.target.value }))}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={emailCfg.includeIps}
                    onChange={(e) => setEmailCfg((p) => ({ ...p, includeIps: e.target.checked }))}
                  />
                  Include Host &amp; Player IP addresses in email digest
                </label>

                <button type="button" className="ops-btn primary" onClick={handleSaveEmailCfg}>
                  Save Email Schedule
                </button>
                {cfgSaved && <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#14453a' }}>{cfgSaved}</div>}
              </div>
            </div>

            {/* One-Click Send Report Now */}
            <div className="ops-card">
              <h3>
                <span>Send Report Now ({rangeLabel})</span>
                <Send size={16} />
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 600 }}>
                  Trigger your cloud email workflow immediately via GitHub Actions, or copy / open the summary in your mail app.
                </p>

                <div className="ops-field">
                  <label htmlFor="ops-gh-pat">
                    GitHub Personal Access Token (stored locally on this browser only)
                  </label>
                  <input
                    id="ops-gh-pat"
                    type="password"
                    className="ops-input"
                    value={ghPat}
                    onChange={(e) => handleSavePat(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="ops-btn primary"
                    disabled={sending}
                    onClick={handleTriggerEmailWorkflow}
                  >
                    <Send size={15} /> {sending ? 'Sending...' : 'Email Me This Report Now'}
                  </button>
                  <button type="button" className="ops-btn" onClick={handleCopyDigest}>
                    {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied!' : 'Copy Summary'}
                  </button>
                  <button type="button" className="ops-btn" onClick={handleMailtoDigest}>
                    <Mail size={15} /> Open Mail App
                  </button>
                </div>

                {sendStatus && (
                  <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#14453a' }}>{sendStatus}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
