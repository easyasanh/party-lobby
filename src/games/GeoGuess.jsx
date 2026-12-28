import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ref, onValue, set, remove } from 'firebase/database';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { db } from '../net/firebaseConfig';

/* Places are fetched live from Wikipedia (image + coordinates) so the bank is huge and
   needs no API key. Titles that fail to load are simply skipped. */
const PLACES = [
  'Machu Picchu', 'Petra', 'Angkor Wat', 'Taj Mahal', 'Great Wall of China', 'Colosseum', 'Eiffel Tower',
  'Big Ben', 'Sagrada Família', 'Acropolis of Athens', 'Stonehenge', 'Pyramids of Giza', 'Sydney Opera House',
  'Golden Gate Bridge', 'Statue of Liberty', 'Christ the Redeemer (statue)', 'Mount Fuji', 'Burj Khalifa',
  'Neuschwanstein Castle', 'Mont-Saint-Michel', 'Santorini', 'Venice', 'Amalfi', 'Cinque Terre', 'Dubrovnik',
  'Prague Castle', 'Charles Bridge', 'Brandenburg Gate', 'Cologne Cathedral', 'Matterhorn', 'Mount Everest',
  'Uluru', 'Great Barrier Reef', 'Milford Sound', 'Hobbiton Movie Set', 'Table Mountain', 'Victoria Falls',
  'Niagara Falls', 'Grand Canyon', 'Yosemite Valley', 'Monument Valley', 'Mount Rushmore', 'Times Square',
  'Hollywood Sign', 'Chichen Itza', 'Iguazu Falls', 'Salar de Uyuni', 'Easter Island', 'Galápagos Islands',
  'Banff National Park', 'CN Tower', 'Lake Louise (Alberta)', 'Reykjavik', 'Blue Lagoon (Iceland)', 'Geirangerfjord',
  'Edinburgh Castle', 'Giant\'s Causeway', 'Cliffs of Moher', 'Tower Bridge', 'Blackpool Tower', 'Snowdon',
  'Ben Nevis', 'Loch Ness', 'Isle of Skye', 'Moscow Kremlin', 'Saint Basil\'s Cathedral', 'Hagia Sophia',
  'Cappadocia', 'Pamukkale', 'Jerusalem', 'Dead Sea', 'Wadi Rum', 'Marrakesh', 'Chefchaouen', 'Sahara',
  'Mount Kilimanjaro', 'Serengeti', 'Zanzibar', 'Cape Town', 'Rio de Janeiro', 'Buenos Aires', 'Havana',
  'Tokyo Skytree', 'Fushimi Inari-taisha', 'Kinkaku-ji', 'Shanghai', 'Hong Kong', 'Forbidden City', 'Terracotta Army',
  'Gardens by the Bay', 'Petronas Towers', 'Ha Long Bay', 'Bagan', 'Borobudur', 'Bali', 'Maldives', 'Varanasi',
  'Golden Temple', 'Lake Baikal', 'Matterhorn', 'Lake Bled', 'Plitvice Lakes National Park', 'Meteora',
  'Alhambra', 'Seville Cathedral', 'Plaza Mayor, Madrid', 'Lisbon', 'Porto', 'Bruges', 'Amsterdam', 'Copenhagen',
  'Stockholm', 'Helsinki', 'Tallinn', 'Kraków', 'Budapest', 'Vienna', 'Hallstatt', 'Zermatt', 'Monaco',
  'Palace of Versailles', 'Louvre', 'Notre-Dame de Paris', 'Arc de Triomphe', 'Pont du Gard', 'Lascaux',
  'Antelope Canyon', 'Death Valley', 'Yellowstone National Park', 'Alcatraz Island', 'Space Needle',
  'French Quarter', 'Miami Beach', 'Mexico City', 'Tulum', 'Panama Canal', 'Lima', 'Cusco', 'Patagonia',
  'Torres del Paine National Park', 'Perito Moreno Glacier', 'Antarctica', 'Svalbard', 'Faroe Islands',
  'Fiordland', 'Queenstown, New Zealand', 'Fraser Island', 'Bondi Beach', 'Melbourne', 'Perth, Western Australia',
];

const copy = {
  en: {
    title: 'Where in the World?',
    intro: 'A photo of a real place appears. Drop a pin on the map. The closer you are, the more points you get.',
    start: 'Start',
    loading: 'Finding a place...',
    round: 'Round',
    reveal: 'Reveal now',
    next: 'Next place',
    finish: 'See final scores',
    again: 'Play again',
    lock: 'Lock in guess',
    locked: 'Locked in. Waiting for the others...',
    tap: 'Tap the map to drop your pin',
    locks: 'locked in',
    away: 'km away',
    noGuess: 'No guess',
    pts: 'pts',
    winner: 'Winner',
    it: 'It was',
    attribution: 'Photos from Wikipedia and Wikimedia Commons',
    back: 'Back to lobby',
    waitHost: 'Waiting for the host',
    failed: 'Could not load a photo. Check the internet connection and press Start to try again.',
  },
  fr: {
    title: 'Où dans le monde ?',
    intro: 'Une photo d’un vrai lieu apparaît. Placez un repère sur la carte. Plus vous êtes proche, plus vous gagnez de points.',
    start: 'Commencer',
    loading: 'Recherche d’un lieu...',
    round: 'Manche',
    reveal: 'Révéler',
    next: 'Lieu suivant',
    finish: 'Voir les scores',
    again: 'Rejouer',
    lock: 'Valider',
    locked: 'Validé. En attente des autres...',
    tap: 'Touchez la carte pour placer votre repère',
    locks: 'ont validé',
    away: 'km',
    noGuess: 'Pas de réponse',
    pts: 'pts',
    winner: 'Gagnant',
    it: 'C’était',
    attribution: 'Photos de Wikipédia et Wikimedia Commons',
    back: 'Retour au salon',
    waitHost: 'En attente de l’hôte',
    failed: 'Impossible de charger une photo. Vérifiez la connexion et réessayez.',
  },
};

const haversineKm = (a, b) => {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const scoreFor = (km) => Math.round(5000 * Math.exp(-km / 1492.7));

const TILES = 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png';

const dot = (color, label = '') =>
  L.divIcon({
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `<div style="width:24px;height:24px;border-radius:50%;background:${color};border:3px solid #111312;box-shadow:2px 2px 0 #111312;display:flex;align-items:center;justify-content:center;font:800 11px Outfit,sans-serif;color:#111312">${label}</div>`,
  });

async function fetchPlace(used) {
  const pool = PLACES.filter((p) => !used.includes(p));
  const list = pool.length ? pool : PLACES;
  for (let i = 0; i < 12; i += 1) {
    const title = list[Math.floor(Math.random() * list.length)];
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
      );
      if (!res.ok) continue;
      const d = await res.json();
      if (!d.coordinates || !d.thumbnail) continue;
      // Wikimedia only serves fixed thumbnail widths (330, 500, 960, 1280...), so 960 is used
      const ow = d.originalimage?.width || 0;
      const img = ow >= 960 ? d.thumbnail.source.replace(/\/\d+px-/, '/960px-') : d.originalimage?.source || d.thumbnail.source;
      const ok = await new Promise((resolve) => {
        const im = new Image();
        const timer = setTimeout(() => resolve(false), 9000);
        im.onload = () => {
          clearTimeout(timer);
          resolve(true);
        };
        im.onerror = () => {
          clearTimeout(timer);
          resolve(false);
        };
        im.src = img;
      });
      if (!ok) continue;
      return {
        key: title,
        name: d.title || title,
        img,
        lat: d.coordinates.lat,
        lon: d.coordinates.lon,
      };
    } catch {
      // try another
    }
  }
  return null;
}

const CSS = `
.geo-shell{width:100%;height:100%;max-height:100%;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:10px 16px 12px;background-color:#14453a;background-image:radial-gradient(rgba(0,0,0,.22) 1.25px,transparent 1.25px);background-size:16px 16px;color:#f4ebd9;font-family:'Outfit',system-ui,sans-serif}
.geo-hud{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 12px;background:#0d3129;border:2.5px solid #111312;border-radius:4px;box-shadow:4px 4px 0 #111312;flex-shrink:0}
.geo-title{font-family:'Space Grotesk','Outfit',sans-serif;font-weight:800;font-size:1.05rem;letter-spacing:.04em;text-transform:uppercase}
.geo-clock{font-family:'Space Grotesk',monospace;font-weight:900;font-size:1.5rem;color:#e59f3c}
.geo-clock.urgent{color:#d64545}
.geo-stage{flex:1;min-height:0;display:grid;grid-template-columns:1.5fr 1fr;gap:14px}
.geo-panel{background:#0d3129;border:3px solid #111312;border-radius:4px;box-shadow:5px 5px 0 #111312;padding:10px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.geo-cream{background:#f4ebd9;color:#111312;border:3px solid #111312;border-radius:4px;box-shadow:5px 5px 0 #111312;padding:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden;gap:8px}
.geo-photo{flex:1;min-height:0;width:100%;object-fit:cover;border:3px solid #111312;border-radius:4px;background:#111312}
.geo-map{flex:1;min-height:0;width:100%;border:3px solid #111312;border-radius:4px;background:#cfe3e8}
.geo-btn{background:#e59f3c;color:#111312;border:2.5px solid #111312;border-radius:4px;box-shadow:4px 4px 0 #111312;padding:11px 16px;font-family:'Space Grotesk','Outfit',sans-serif;font-weight:900;font-size:.98rem;text-transform:uppercase;letter-spacing:.04em;cursor:pointer}
.geo-btn:disabled{opacity:.5;cursor:not-allowed}
.geo-btn.alt{background:#f4ebd9;box-shadow:3px 3px 0 #111312}
.geo-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;background:#fff;border:2px solid #111312;border-radius:4px;box-shadow:2px 2px 0 #111312;font-weight:800}
.geo-list{display:flex;flex-direction:column;gap:7px;overflow-y:auto;min-height:0}
.geo-phone{width:100%;height:100%;max-height:100%;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:8px 10px 10px;background-color:#14453a;color:#f4ebd9;font-family:'Outfit',system-ui,sans-serif}
.geo-phone .geo-photo{flex:0 0 32%;min-height:120px}
.geo-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px}
.leaflet-container{font-family:'Outfit',sans-serif}
`;

function Pinboard({ place, guesses, players, reveal, onPick, picked, disabled }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const pickRef = useRef(null);
  const pickCb = useRef(onPick);
  pickCb.current = onPick;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  useEffect(() => {
    const map = L.map(elRef.current, { worldCopyJump: true, minZoom: 1, zoomControl: !reveal, attributionControl: true }).setView(
      [25, 10],
      1
    );
    L.tileLayer(TILES, { attribution: '&copy; OSM &copy; CARTO', subdomains: 'abcd', maxZoom: 12 }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    if (onPick) {
      map.on('click', (e) => {
        if (disabledRef.current) return;
        pickCb.current({ lat: e.latlng.lat, lon: e.latlng.lng });
      });
    }
    const t1 = setTimeout(() => map.invalidateSize(), 80);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      map.remove();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onPick) return;
    if (pickRef.current) {
      map.removeLayer(pickRef.current);
      pickRef.current = null;
    }
    if (picked) {
      pickRef.current = L.marker([picked.lat, picked.lon], { icon: dot('#e59f3c') }).addTo(map);
    }
  }, [picked, onPick]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (!reveal || !place) return;
    const pts = [[place.lat, place.lon]];
    L.marker([place.lat, place.lon], { icon: dot('#2ec4b6', '★') }).addTo(layer);
    Object.entries(guesses || {}).forEach(([pid, g]) => {
      if (!g) return;
      const p = players.find((x) => x.id === pid);
      L.polyline(
        [
          [g.lat, g.lon],
          [place.lat, place.lon],
        ],
        { color: '#111312', weight: 2, dashArray: '5 6' }
      ).addTo(layer);
      L.marker([g.lat, g.lon], { icon: dot(p?.color || '#e59f3c', (p?.name || '?').slice(0, 1).toUpperCase()) }).addTo(layer);
      pts.push([g.lat, g.lon]);
    });
    setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(pts, { padding: [40, 40], maxZoom: 6 });
    }, 120);
  }, [reveal, place, guesses, players]);

  return <div ref={elRef} className="geo-map" />;
}

export default function GeoGuess({
  role,
  roomCode,
  players = [],
  me,
  settings = {},
  lang = 'en',
  onAwardPoints,
  onReturnToLobby,
  renderReactions,
}) {
  const isHost = role === 'host';
  const myId = me?.id || '';
  const cleanRoom = (roomCode || '').toUpperCase().trim();
  const T = copy[lang] || copy.en;
  const base = `lobbies/${cleanRoom}/games/geoguess`;

  const activePlayers = useMemo(() => (players || []).filter((p) => p && p.id && p.online !== false), [players]);
  const [gs, setGs] = useState(null);
  const [guesses, setGuesses] = useState({});
  const [pick, setPick] = useState(null);
  const gsRef = useRef(null);
  const guessesRef = useRef({});
  const awardedRef = useRef(null);
  const busyRef = useRef(false);

  const writeState = useCallback(
    (next) => {
      gsRef.current = next;
      setGs(next);
      set(ref(db, `${base}/state`), next);
    },
    [base]
  );

  useEffect(() => {
    if (!cleanRoom) return undefined;
    const u1 = onValue(ref(db, `${base}/state`), (snap) => {
      const v = snap.val();
      if (v) {
        gsRef.current = v;
        setGs(v);
      } else if (isHost) {
        writeState({
          gameId: `geo_${Date.now()}`,
          phase: 'INTRO',
          round: 0,
          rounds: Number(settings?.rounds) || 5,
          timerSeconds: Number(settings?.timerSeconds ?? 60),
          remainingSeconds: 0,
          endAt: 0,
          place: null,
          totals: {},
          results: {},
          used: [],
        });
      }
    });
    const u2 = onValue(ref(db, `${base}/guesses`), (snap) => {
      const v = snap.val() || {};
      guessesRef.current = v;
      setGuesses(v);
    });
    return () => {
      u1();
      u2();
    };
  }, [cleanRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  const roundKey = gs ? `${gs.gameId}_${gs.round}` : '';
  const roundGuesses = guesses[roundKey] || {};

  /* reset local pin on new round */
  useEffect(() => {
    setPick(null);
  }, [roundKey]);

  const doReveal = useCallback(() => {
    const cur = gsRef.current;
    if (!cur || cur.phase !== 'GUESSING') return;
    const g = guessesRef.current[`${cur.gameId}_${cur.round}`] || {};
    const results = {};
    const totals = { ...(cur.totals || {}) };
    Object.entries(g).forEach(([pid, v]) => {
      if (!v) return;
      const km = haversineKm(v, cur.place);
      const pts = scoreFor(km);
      results[pid] = { km: Math.round(km), pts };
      totals[pid] = (totals[pid] || 0) + pts;
    });
    writeState({ ...cur, phase: 'REVEAL', results, totals, remainingSeconds: 0, endAt: 0 });
  }, [writeState]);

  const startRound = useCallback(
    async (fresh) => {
      if (busyRef.current) return;
      busyRef.current = true;
      const cur = fresh || gsRef.current;
      writeState({ ...cur, phase: 'LOADING', failed: false });
      const place = await fetchPlace(cur.used || []);
      busyRef.current = false;
      if (!place) {
        writeState({ ...cur, phase: 'INTRO', failed: true });
        return;
      }
      const round = (cur.round || 0) + 1;
      const t = Number(cur.timerSeconds) || 0;
      writeState({
        ...cur,
        phase: 'GUESSING',
        round,
        place,
        used: [...(cur.used || []), place.key],
        results: {},
        endAt: t ? Date.now() + t * 1000 : 0,
        remainingSeconds: t,
      });
    },
    [writeState]
  );

  /* host countdown + auto reveal when everyone locked */
  useEffect(() => {
    if (!isHost || gs?.phase !== 'GUESSING') return undefined;
    const iv = setInterval(() => {
      const cur = gsRef.current;
      if (!cur || cur.phase !== 'GUESSING') return;
      const g = guessesRef.current[`${cur.gameId}_${cur.round}`] || {};
      const all = activePlayers.length > 0 && activePlayers.every((p) => g[p.id]);
      if (all) {
        doReveal();
        return;
      }
      if (cur.endAt) {
        const left = Math.max(0, Math.ceil((cur.endAt - Date.now()) / 1000));
        if (left <= 0) {
          doReveal();
          return;
        }
        if (left !== cur.remainingSeconds) {
          gsRef.current = { ...cur, remainingSeconds: left };
          setGs(gsRef.current);
          set(ref(db, `${base}/state/remainingSeconds`), left);
        }
      }
    }, 400);
    return () => clearInterval(iv);
  }, [isHost, gs?.phase, activePlayers, doReveal, base]);

  const finishGame = () => {
    const cur = gsRef.current;
    writeState({ ...cur, phase: 'GAME_OVER' });
    if (onAwardPoints && awardedRef.current !== cur.gameId) {
      awardedRef.current = cur.gameId;
      const ranked = [...activePlayers].sort((a, b) => (cur.totals?.[b.id] || 0) - (cur.totals?.[a.id] || 0));
      const entries = ranked.map((p, i) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        points: i === 0 ? 3 : i === 1 ? 2 : i === 2 ? 1 : 0,
        win: i === 0,
      }));
      if (entries.length) onAwardPoints(entries);
    }
  };

  const playAgain = () => {
    remove(ref(db, `${base}/guesses`));
    startRound({
      gameId: `geo_${Date.now()}`,
      round: 0,
      rounds: gsRef.current?.rounds || 5,
      timerSeconds: gsRef.current?.timerSeconds ?? 60,
      totals: {},
      results: {},
      used: gsRef.current?.used || [],
    });
  };

  const lockGuess = () => {
    if (!pick || !roundKey) return;
    set(ref(db, `${base}/guesses/${roundKey}/${myId}`), pick);
  };

  const nameOf = (id) => players.find((p) => p.id === id)?.name || '?';
  const colorOf = (id) => players.find((p) => p.id === id)?.color || '#e59f3c';
  const ranking = (gs ? activePlayers : [])
    .map((p) => ({ p, total: gs?.totals?.[p.id] || 0, r: gs?.results?.[p.id] }))
    .sort((a, b) => b.total - a.total);
  const lockedCount = activePlayers.filter((p) => roundGuesses[p.id]).length;

  if (!gs) {
    return (
      <>
        <style>{CSS}</style>
        <div className="geo-shell">
          <div className="geo-center">{T.title}</div>
        </div>
      </>
    );
  }

  const isRevealish = gs.phase === 'REVEAL';

  /* ---------------- HOST ---------------- */
  if (isHost) {
    return (
      <>
        <style>{CSS}</style>
        <div className="geo-shell">
          <div className="geo-hud">
            <span className="geo-title">{T.title}</span>
            {gs.round > 0 && gs.phase !== 'GAME_OVER' && (
              <span style={{ fontWeight: 800 }}>
                {T.round} {gs.round}/{gs.rounds}
              </span>
            )}
            {gs.phase === 'GUESSING' && (
              <span style={{ fontWeight: 800 }}>
                {lockedCount}/{activePlayers.length} {T.locks}
              </span>
            )}
            {gs.phase === 'GUESSING' && gs.endAt > 0 && (
              <span className={`geo-clock ${gs.remainingSeconds <= 10 ? 'urgent' : ''}`}>{gs.remainingSeconds}s</span>
            )}
          </div>

          {(gs.phase === 'INTRO' || gs.phase === 'LOADING') && (
            <div className="geo-panel" style={{ flex: 1 }}>
              <div className="geo-center">
                <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 900, fontSize: '2.2rem' }}>{T.title}</div>
                <div style={{ maxWidth: 560, fontWeight: 600 }}>{gs.phase === 'LOADING' ? T.loading : gs.failed ? T.failed : T.intro}</div>
                {gs.phase === 'INTRO' && (
                  <button type="button" className="geo-btn" disabled={activePlayers.length < 1} onClick={() => startRound()}>
                    {T.start}
                  </button>
                )}
              </div>
            </div>
          )}

          {(gs.phase === 'GUESSING' || gs.phase === 'REVEAL') && gs.place && (
            <div className="geo-stage">
              <div className="geo-panel">
                {isRevealish ? (
                  <Pinboard reveal place={gs.place} guesses={roundGuesses} players={players} />
                ) : (
                  <img className="geo-photo" src={gs.place.img} alt="" />
                )}
              </div>
              <div className="geo-cream">
                {isRevealish && (
                  <>
                    <img
                      src={gs.place.img}
                      alt=""
                      style={{ height: '28%', objectFit: 'cover', border: '2.5px solid #111312', borderRadius: 4 }}
                    />
                    <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 900, fontSize: '1.3rem' }}>
                      {T.it} {gs.place.name}
                    </div>
                  </>
                )}
                <div className="geo-list" style={{ flex: 1 }}>
                  {ranking.map(({ p, total, r }, i) => (
                    <div key={p.id} className="geo-row">
                      <span>
                        <span style={{ color: p.color }}>●</span> {i + 1}. {p.name}
                      </span>
                      <span>
                        {isRevealish
                          ? r
                            ? `${r.km.toLocaleString()} ${T.away} · +${r.pts}`
                            : T.noGuess
                          : roundGuesses[p.id]
                          ? '✓'
                          : '...'}
                        {'  '}
                        <strong>{total}</strong>
                      </span>
                    </div>
                  ))}
                </div>
                {gs.phase === 'GUESSING' && (
                  <button type="button" className="geo-btn alt" onClick={doReveal}>
                    {T.reveal}
                  </button>
                )}
                {isRevealish && (
                  <button
                    type="button"
                    className="geo-btn"
                    onClick={() => (gs.round >= gs.rounds ? finishGame() : startRound())}
                  >
                    {gs.round >= gs.rounds ? T.finish : T.next}
                  </button>
                )}
                <div style={{ fontSize: '.7rem', opacity: 0.65 }}>{T.attribution}</div>
              </div>
            </div>
          )}

          {gs.phase === 'GAME_OVER' && (
            <div className="geo-cream" style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 900, fontSize: '1.8rem' }}>
                {T.winner}: {ranking[0]?.p.name}
              </div>
              <div className="geo-list" style={{ flex: 1 }}>
                {ranking.map(({ p, total }, i) => (
                  <div key={p.id} className="geo-row">
                    <span>
                      <span style={{ color: p.color }}>●</span> {i + 1}. {p.name}
                    </span>
                    <strong>{total}</strong>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="geo-btn" style={{ flex: 1 }} onClick={playAgain}>
                  {T.again}
                </button>
                {onReturnToLobby && (
                  <button type="button" className="geo-btn alt" onClick={onReturnToLobby}>
                    {T.back}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  /* ---------------- PHONE ---------------- */
  const mine = roundGuesses[myId];
  const myRes = gs.results?.[myId];
  return (
    <>
      <style>{CSS}</style>
      <div className="geo-phone">
        {gs.phase === 'GUESSING' && gs.place ? (
          <>
            <div className="geo-hud" style={{ padding: '5px 10px' }}>
              <span className="geo-title" style={{ fontSize: '.9rem' }}>
                {T.round} {gs.round}/{gs.rounds}
              </span>
              {gs.endAt > 0 && <span className={`geo-clock ${gs.remainingSeconds <= 10 ? 'urgent' : ''}`} style={{ fontSize: '1.1rem' }}>{gs.remainingSeconds}s</span>}
            </div>
            <img className="geo-photo" src={gs.place.img} alt="" />
            <Pinboard
              key={roundKey}
              onPick={setPick}
              picked={mine || pick}
              disabled={Boolean(mine)}
            />
            <button type="button" className="geo-btn" disabled={!pick || Boolean(mine)} onClick={lockGuess}>
              {mine ? T.locked : pick ? T.lock : T.tap}
            </button>
          </>
        ) : (
          <div className="geo-center">
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 900, fontSize: '1.5rem' }}>
              {gs.phase === 'REVEAL' && gs.place
                ? `${T.it} ${gs.place.name}`
                : gs.phase === 'GAME_OVER'
                ? `${T.winner}: ${ranking[0]?.p.name || ''}`
                : gs.phase === 'LOADING'
                ? T.loading
                : T.waitHost}
            </div>
            {gs.phase === 'REVEAL' && (
              <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                {myRes ? `${myRes.km.toLocaleString()} ${T.away} · +${myRes.pts} ${T.pts}` : T.noGuess}
              </div>
            )}
            {gs.phase === 'GAME_OVER' && (
              <div style={{ fontWeight: 800 }}>
                {gs.totals?.[myId] || 0} {T.pts}
              </div>
            )}
            {(gs.phase === 'REVEAL' || gs.phase === 'GAME_OVER') && renderReactions && (
              <div style={{ width: '100%' }}>{renderReactions()}</div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
