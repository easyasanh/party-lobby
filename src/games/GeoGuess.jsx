import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ref, onValue, set, remove } from 'firebase/database';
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
    intro: 'A photo of a real place appears. Pick the right name from four choices. Faster correct answers score more.',
    start: 'Start',
    loading: 'Finding a place...',
    round: 'Round',
    reveal: 'Reveal now',
    next: 'Next place',
    finish: 'See final scores',
    again: 'Play again',
    lock: 'Pick',
    locked: 'Locked in. Waiting for the others...',
    tap: 'Where is this?',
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
    intro: 'Une photo d’un vrai lieu apparaît. Choisissez le bon nom parmi quatre. Plus vous répondez vite, plus vous gagnez.',
    start: 'Commencer',
    loading: 'Recherche d’un lieu...',
    round: 'Manche',
    reveal: 'Révéler',
    next: 'Lieu suivant',
    finish: 'Voir les scores',
    again: 'Rejouer',
    lock: 'Valider',
    locked: 'Validé. En attente des autres...',
    tap: 'C’est où ?',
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

const cleanName = (t) => t.replace(/ \(.*\)$/, '').replace(/, .*$/, '');
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pointsFor = (ms, totalMs) => {
  if (!totalMs) return 800;
  return 500 + Math.round(500 * Math.max(0, 1 - ms / totalMs));
};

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
      if (!d.thumbnail) continue;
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
      const name = cleanName(title);
      const others = shuffle(
        [...new Set(PLACES.filter((x) => x !== title).map(cleanName))].filter((n) => n !== name)
      ).slice(0, 3);
      const options = shuffle([name, ...others]);
      return { key: title, name, img, options, correct: options.indexOf(name) };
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
.geo-phone .geo-photo{flex:1;min-height:120px}
.geo-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px}
.geo-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.geo-opt{background:#f4ebd9;color:#111312;border:2.5px solid #111312;border-radius:4px;box-shadow:3px 3px 0 #111312;padding:10px 8px;font-family:'Space Grotesk','Outfit',sans-serif;font-weight:800;font-size:1rem;text-align:center;cursor:pointer}
.geo-opt.right{background:#2ec4b6}
.geo-opt.dim{opacity:.45}
.geo-opt.picked{background:#e59f3c}
.geo-opts.phone .geo-opt{min-height:64px;font-size:.98rem}
`;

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
          rounds: Number(settings?.rounds) || 8,
          timerSeconds: Number(settings?.timerSeconds ?? 20),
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

  const doReveal = useCallback(() => {
    const cur = gsRef.current;
    if (!cur || cur.phase !== 'GUESSING') return;
    const g = guessesRef.current[`${cur.gameId}_${cur.round}`] || {};
    const results = {};
    const totals = { ...(cur.totals || {}) };
    const totalMs = (Number(cur.timerSeconds) || 0) * 1000;
    Object.entries(g).forEach(([pid, v]) => {
      if (!v) return;
      const correct = v.idx === cur.place.correct;
      const pts = correct ? pointsFor(Math.max(0, (v.ts || 0) - (cur.startedAt || 0)), totalMs) : 0;
      results[pid] = { idx: v.idx, correct, pts };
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
        startedAt: Date.now(),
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
      rounds: gsRef.current?.rounds || 8,
      timerSeconds: gsRef.current?.timerSeconds ?? 20,
      totals: {},
      results: {},
      used: gsRef.current?.used || [],
    });
  };

  const lockGuess = (idx) => {
    if (!roundKey || roundGuesses[myId]) return;
    set(ref(db, `${base}/guesses/${roundKey}/${myId}`), { idx, ts: Date.now() });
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
                <img className="geo-photo" src={gs.place.img} alt="" />
                <div className="geo-opts" style={{ marginTop: 10 }}>
                  {gs.place.options.map((o, i) => (
                    <div
                      key={o}
                      className={`geo-opt ${isRevealish ? (i === gs.place.correct ? 'right' : 'dim') : ''}`}
                    >
                      {o}
                    </div>
                  ))}
                </div>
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
                            ? `${r.correct ? '✓' : '✗'} +${r.pts}`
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
            <div style={{ fontWeight: 800, textAlign: 'center' }}>{mine ? T.locked : T.tap}</div>
            <div className="geo-opts phone">
              {gs.place.options.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  disabled={Boolean(mine)}
                  className={`geo-opt ${mine && mine.idx === i ? 'picked' : ''}`}
                  onClick={() => lockGuess(i)}
                >
                  {o}
                </button>
              ))}
            </div>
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
                {myRes ? `${myRes.correct ? '✓' : '✗'} +${myRes.pts} ${T.pts}` : T.noGuess}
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
