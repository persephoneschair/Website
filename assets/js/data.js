/*
 * Game Night – data layer.
 *
 * Every read of external data goes through this file, so when the storage
 * moves (e.g. Penny Bank off GitHub) only this file needs to change.
 *
 * Sources (legacy pipeline, unchanged):
 *   - Episodes: the published Google Sheet, one tab per season (S1, S2, ...),
 *     read as CSV. PapaParse must be loaded on pages that use episodes.
 *   - Penny Bank: JSON text files in github.com/persephoneschair/PennyStorage,
 *     or Kore's Penny ledger in Firestore. PENNY_SOURCE below chooses.
 *   - Play: the list of formats below, with tile art from the login app.
 */
(function () {
  const GN = (window.GN = window.GN || {});

  // THE PENNY SWITCH: where the Penny Bank and the homepage's top five read from.
  //   'github'  the Unity bank's files in PennyStorage
  //   'kore'    Kore's Penny ledger, the real bank from go-live
  // Go-live is changing this one word, and so is going back. To look at the other
  // source first, add ?pennys=kore (or ?pennys=github) to a page's address: it
  // lasts for that browser tab only, and ?pennys=off ends it.
  const PENNY_SOURCE = 'kore';
  // Receipts (what each Penny was for) on a player's page, from Kore's ledger only.
  // false takes them off the page and stops their reads; nothing else changes.
  const PENNY_RECEIPTS = true;

  const SHEET_BASE = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSj7yentjlJS9OgA-nYRn8tRm7CTUaSUSaUGWIoUB--XInwzGXD5HsNuDjwfclPOyCkw8rW4MuuN5fM';

  // Known season tabs. New seasons are discovered automatically from the
  // published sheet's tab list (tabs named "S<number>"); this list is only
  // the fallback if that lookup fails.
  const FALLBACK_SEASON_GIDS = {
    1: '757152741', 2: '2023760030', 3: '301515880', 4: '1288561065',
    5: '1845908747', 6: '449618691', 7: '662667958', 8: '378990445',
    9: '1144281968', 10: '859905086', 11: '1617015858', 12: '552496685',
    13: '2132100717', 14: '1201410527', 15: '1389368663', 16: '1645022033',
    17: '1776757633', 18: '160676996', 19: '1913635729', 20: '233501622',
    21: '1780699317', 22: '923906966', 23: '577973124'
  };

  // The Play page's formats grid. Its tiles come from the live lookup
  // (admin.persephoneschair.com/api/formats: Live Kore formats, [{key, name}]);
  // each tile's art is KORE_ART + key + '.png'.
  const KORE_ART = 'https://login.persephoneschair.com/img/';
  const KORE_LOOKUP = 'https://admin.persephoneschair.com/api/formats';
  // The fallback only: drawn when the lookup fails or takes more than about 4
  // seconds, and the source of formats with their own app (ownApp), which the
  // lookup leaves out. Keep it to formats that are Live in the Admin Console.
  const KORE_FORMATS = [
    { key: 'abyss', name: 'The Abyss' },
    { key: 'apex', name: 'APEX' },
    { key: 'bamboozle', name: 'Bamboozle!' },
    { key: 'battlefront', name: 'Battlefront' },
    { key: 'biddingWar', name: 'Bidding War' },
    { key: 'crossfire', name: 'Crossfire' },
    { key: 'cryptex', name: 'Cryptex' },
    { key: 'dangerZone', name: 'DangerZone' },
    { key: 'dataLeak', name: 'Data Leak' },
    { key: 'defcon', name: 'DEFCON' },
    { key: 'distinction', name: 'Distinction!' },
    { key: 'escapeArtist', name: 'The Escape Artist' },
    { key: 'faceOff', name: 'Face/Off', ownApp: 'https://faceoff.persephoneschair.com' },
    { key: 'frontPage', name: 'Front Page' },
    { key: 'moneybox', name: 'Moneybox' },
    { key: 'musicQuizLive', name: 'The Music Quiz Live' },
    { key: 'pictureThis', name: 'Picture This!' },
    { key: 'plinko', name: 'Plinko: The Quiz' },
    { key: 'purge', name: 'The Purge' },
    { key: 'pyramid', name: 'The Pyramid' },
    { key: 'redHerrings', name: 'Red Herrings!' },
    { key: 'riskyBusiness', name: 'Risky Business' },
    { key: 'shattered', name: 'Shattered' }
  ];

  const PENNY_BASE = 'https://raw.githubusercontent.com/persephoneschair/PennyStorage/main/';
  const PENNY_PLAYERS_FILE = 'NewPennys.txt';

  // Format files shown on the site. Files ending "Leaderboard.txt" hold
  // [{playerName, playerScore}]; the rest hold {goldMedallists, ...}.
  const PENNY_FORMATS = [
    ['Abyss.txt', 'The Abyss'],
    ['Apex.txt', 'APEX'],
    ['Battlefront.txt', 'Battlefront'],
    ['BiddingWar.txt', 'Bidding War'],
    ['Crossfire.txt', 'Crossfire'],
    ['Cryptex.txt', 'Cryptex'],
    ['DangerZone.txt', 'DangerZone'],
    ['DataLeak.txt', 'Data Leak'],
    ['DEFCON.txt', 'DEFCON'],
    ['Distinction.txt', 'Distinction!'],
    ['EscapeArtist.txt', 'The Escape Artist'],
    ['FrontPage.txt', 'Front Page'],
    ['GoogleThat.txt', 'Google That!'],
    ['Hive.txt', 'The Hive'],
    ['HiveLeaderboard.txt', 'The Hive Leaderboard'],
    ['Mole.txt', 'The Mole'],
    ['MoleLeaderboard.txt', 'The Mole Leaderboard'],
    ['Moneybox.txt', 'Moneybox'],
    ['MoneyboxLeaderboard.txt', 'Moneybox Leaderboard'],
    ['MusicQuizLive.txt', 'The Music Quiz Live'],
    ['PictureThis.txt', 'Picture This!'],
    ['PowerPlay.txt', 'PowerPlay'],
    ['Purge.txt', 'The Purge'],
    ['Pyramid.txt', 'The Pyramid'],
    ['RedHerrings.txt', 'Red Herrings!'],
    ['RiskyBusiness.txt', 'Risky Business'],
    ['Spotlight.txt', 'Spotlight'],
    ['SpotlightLeaderboard.txt', 'Spotlight Leaderboard']
  ].map(([file, label]) => ({
    file,
    id: file.replace(/\.txt$/, ''),
    label,
    type: /Leaderboard\.txt$/.test(file) ? 'leaderboard' : 'medals'
  }));

  const MEDAL_TYPES = ['gold', 'silver', 'bronze', 'lobby'];

  // Kore's Penny ledger, over Firestore's public REST API: no library and no key,
  // since the ledger's rules let anyone read it. Shapes: kore's
  // packages/shared/src/pennys.ts.
  const KORE_LEDGER = 'https://firestore.googleapis.com/v1/projects/persephone-s-chair-games/databases/(default)/documents';
  const KORE_CACHE_MS = 5 * 60 * 1000;
  // The ledger's rules allow no more than 20 of a player's receipts a request.
  const RECEIPTS_PAGE = 20;
  // Carried into Kore's ledger, but never shown on this site. Every other cabinet
  // and board is listed by the ledger itself, so new formats appear on their own.
  const KORE_NOT_SHOWN = ['dealersDen', 'millionaire'];

  // ---------- small utilities ----------

  function fetchWithTimeout(url, ms, init) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms || 15000) : null;
    return fetch(url, Object.assign({}, init, ctrl ? { signal: ctrl.signal } : null))
      .then((res) => {
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} for ${url}`), { status: res.status });
        return res;
      })
      .finally(() => timer && clearTimeout(timer));
  }

  // Short-lived cache in sessionStorage; silently does nothing if storage
  // is unavailable (private mode, blocked site data).
  const store = {
    // The value with the time it was stored: { t, v }.
    entry(key, maxAgeMs) {
      try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        const item = JSON.parse(raw);
        return Date.now() - item.t > maxAgeMs ? null : item;
      } catch (e) {
        return null;
      }
    },
    get(key, maxAgeMs) {
      const item = store.entry(key, maxAgeMs);
      return item && item.v;
    },
    set(key, value) {
      try {
        sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v: value }));
      } catch (e) { /* ignore */ }
    }
  };

  const memo = new Map();
  function once(key, fn) {
    if (!memo.has(key)) {
      const p = fn();
      memo.set(key, p);
      p.catch(() => memo.delete(key)); // allow a retry after failure
    }
    return memo.get(key);
  }

  // ---------- Kore formats (Play page) ----------

  // The Live Kore formats from the lookup, plus the fallback list's own-app
  // formats (Face/Off), which the lookup leaves out. If the lookup fails or
  // takes more than about 4 seconds, the fallback list. Never rejects.
  function getKoreFormats() {
    return once('koreFormats', () =>
      fetchWithTimeout(KORE_LOOKUP, 4000)
        .then((res) => res.json())
        .then((rows) => {
          const live = (Array.isArray(rows) ? rows : [])
            .filter((f) => f && typeof f.name === 'string' && f.name &&
              typeof f.key === 'string' && /^[A-Za-z0-9_-]+$/.test(f.key))
            .map((f) => ({ key: f.key, name: f.name }));
          if (!live.length) throw new Error('No formats in the lookup');
          const keys = new Set(live.map((f) => f.key));
          return live.concat(KORE_FORMATS.filter((f) => f.ownApp && !keys.has(f.key)));
        })
        .catch((error) => {
          console.warn('Formats lookup unavailable, using the fallback list', error);
          return KORE_FORMATS.slice();
        })
    );
  }

  // ---------- episodes ----------

  function seasonList(gidByNumber) {
    return Object.keys(gidByNumber)
      .map(Number)
      .sort((a, b) => a - b)
      .map((n) => ({ number: n, name: `Season ${n}`, gid: gidByNumber[n] }));
  }

  function getSeasons() {
    return once('seasons', async () => {
      const cached = store.get('gn:seasons', 30 * 60 * 1000);
      if (cached) return cached;
      const gids = Object.assign({}, FALLBACK_SEASON_GIDS);
      try {
        const html = await (await fetchWithTimeout(`${SHEET_BASE}/pubhtml`, 6000)).text();
        const re = /name:\s*"S(\d+)"[^}]*?gid:\s*"(\d+)"/g;
        let m;
        while ((m = re.exec(html))) gids[Number(m[1])] = m[2];
      } catch (e) {
        console.warn('Season list lookup failed; using the built-in list.', e);
      }
      const list = seasonList(gids);
      store.set('gn:seasons', list);
      return list;
    });
  }

  function parseCsv(text) {
    if (!window.Papa) throw new Error('PapaParse is not loaded');
    return window.Papa.parse(text, { header: true, skipEmptyLines: true }).data;
  }

  function youTubeId(url) {
    const m = String(url || '').match(/(?:youtube\.com\/.*[?&]v=|youtu\.be\/)([\w-]{6,})/);
    return m ? m[1] : null;
  }

  function splitFormats(s) {
    return String(s || '').split(/[,;&]+/).map((f) => f.trim()).filter(Boolean);
  }

  function toEpisode(row, seasonNumber) {
    const videoId = youTubeId(row['YouTube Link']);
    if (!videoId) return null;
    return {
      season: seasonNumber,
      code: (row.Episode || '').trim(),
      ordinal: (row.Ordinal || '').replace(/[[\]]/g, '').trim(),
      date: (row.Date || '').trim(),
      formats: splitFormats(row.Formats),
      guests: (row.Guests || '').trim(),
      features: (row.Features || '').trim(),
      title: (row['Episode Title'] || '').trim(),
      author: (row['Title Author'] || '').trim(),
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumb: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
    };
  }

  // The "coming soon" video used as the link for scheduled-but-unaired rows.
  const PLACEHOLDER_VIDEO_IDS = new Set(['f1srUafNMAk']);

  // Flag rows that aren't real episodes yet: they link to the placeholder
  // video, or (if a different placeholder is ever used) share a video with
  // other rows and have no title. Many real early episodes have no title, so
  // a missing title alone is not enough.
  function markUpcoming(episodes) {
    const counts = new Map();
    episodes.forEach((e) => counts.set(e.videoId, (counts.get(e.videoId) || 0) + 1));
    episodes.forEach((e) => {
      e.upcoming = PLACEHOLDER_VIDEO_IDS.has(e.videoId) || (!e.title && counts.get(e.videoId) > 1);
    });
    return episodes;
  }

  function getSeasonEpisodes(season) {
    return once(`season:${season.gid}`, async () => {
      const key = `gn:season:${season.gid}`;
      let text = store.get(key, 10 * 60 * 1000);
      if (!text) {
        text = await (await fetchWithTimeout(`${SHEET_BASE}/pub?gid=${season.gid}&single=true&output=csv`)).text();
        store.set(key, text);
      }
      return markUpcoming(parseCsv(text).map((r) => toEpisode(r, season.number)).filter(Boolean));
    });
  }

  // The most recent aired episode, looking back a season if the newest one
  // only has placeholders so far.
  async function getLatestEpisode() {
    const seasons = await getSeasons();
    for (let i = seasons.length - 1; i >= Math.max(0, seasons.length - 2); i--) {
      const eps = await getSeasonEpisodes(seasons[i]);
      const aired = eps.filter((e) => !e.upcoming);
      if (aired.length) return aired[aired.length - 1];
    }
    return null;
  }

  // ---------- Penny Bank ----------
  //
  // Both sources give the page the same things:
  //   players   { id, ref, name, login, credits, current, total, lapsed? }
  //   formats   { id, label, type: 'medals', rows: [{ id, ref, name, gold, ... }] }
  //             { id, label, type: 'leaderboard', order, rows: [{ id, ref, name, score, label? }] }
  // `id` says who a row belongs to and `ref` is what goes in ?player=. The GitHub
  // files know people only by name, so there all of them are the name.

  // ---------- Penny Bank: the GitHub files ----------

  async function getJson(file) {
    const res = await fetchWithTimeout(PENNY_BASE + encodeURIComponent(file));
    return res.json();
  }

  function githubPlayers() {
    return once('penny:players', async () => {
      const data = await getJson(PENNY_PLAYERS_FILE);
      return (data.playerList || []).map((p) => ({
        id: p.PlayerName,
        ref: p.PlayerName,
        name: p.PlayerName,
        login: p.PlayerName,
        credits: Number(p.AuthorCredits) || 0,
        current: Number(p.CurrentSeasonPennys) || 0,
        total: Number(p.AllTimePennys) || 0
      }));
    });
  }

  function normaliseFormat(format, data) {
    if (format.type === 'leaderboard') {
      const rows = (Array.isArray(data) ? data : []).map((r) => ({
        id: r.playerName,
        ref: r.playerName,
        name: r.playerName,
        score: Number(r.playerScore) || 0
      }));
      return Object.assign({}, format, { rows });
    }
    const counts = new Map();
    MEDAL_TYPES.forEach((type) => {
      (data[`${type}Medallists`] || []).forEach((name) => {
        if (!counts.has(name)) counts.set(name, { id: name, ref: name, name, gold: 0, silver: 0, bronze: 0, lobby: 0 });
        counts.get(name)[type]++;
      });
    });
    return Object.assign({}, format, { rows: Array.from(counts.values()) });
  }

  // Loads every format file in parallel. Formats that fail to load are
  // returned with an `error` so the page can carry on without them.
  function githubFormats() {
    return once('penny:formats', () =>
      Promise.all(
        PENNY_FORMATS.map((f) =>
          getJson(f.file)
            .then((data) => normaliseFormat(f, data))
            .catch((error) => {
              console.warn(`Could not load ${f.file}`, error);
              return Object.assign({}, f, { rows: [], error });
            })
        )
      )
    );
  }

  // ---------- Penny Bank: Kore's ledger ----------

  // Reads one thing from the ledger and keeps it for a few minutes, on this page and
  // for the next page in the same tab. A failure is not kept, so it can be retried.
  const koreMemo = new Map();
  function koreCached(key, read) {
    const kept = koreMemo.get(key);
    if (kept && Date.now() - kept.t <= KORE_CACHE_MS) return kept.p;
    const stored = store.entry(`gn:kore:${key}`, KORE_CACHE_MS);
    const entry = stored
      ? { t: stored.t, p: Promise.resolve(stored.v) }
      : { t: Date.now(), p: read() };
    koreMemo.set(key, entry);
    if (!stored) {
      entry.p.then(
        (v) => store.set(`gn:kore:${key}`, v),
        () => { if (koreMemo.get(key) === entry) koreMemo.delete(key); }
      );
    }
    return entry.p;
  }

  // Firestore's REST API wraps every value in its type; this takes the wrapping off.
  function plainValue(v) {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('booleanValue' in v) return v.booleanValue;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(plainValue);
    if ('mapValue' in v) return plainFields(v.mapValue.fields);
    return null;
  }
  function plainFields(fields) {
    const out = {};
    Object.keys(fields || {}).forEach((k) => { out[k] = plainValue(fields[k]); });
    return out;
  }

  // One summary document (one read). A cabinet or board nobody is in yet may not have
  // been written, so `missing` is what to use then; without it, that is a failure.
  function koreSummary(id, missing) {
    return koreCached(id, async () => {
      try {
        const res = await fetchWithTimeout(`${KORE_LEDGER}/pennySummary/${encodeURIComponent(id)}`);
        return plainFields((await res.json()).fields);
      } catch (e) {
        if (e.status === 404 && missing) return missing;
        throw e;
      }
    });
  }

  // Everyone on the board, by today's Twitch name, or by the old name for anyone the
  // import could not match to Twitch (holder "legacy:<login>"). Worked out once per
  // copy of the board.
  let korePeople = { board: null, players: [], byId: new Map() };
  async function koreBoard() {
    const board = await koreSummary('board');
    if (korePeople.board !== board) {
      const rows = board.rows || [];
      // Links use the login. If an old name and a current account share one (Twitch gives
      // names away again), the current account has it and the old name is linked by holder.
      const owner = new Map();
      rows.forEach((r) => {
        if (!owner.has(r.login) || !r.holder.startsWith('legacy:')) owner.set(r.login, r.holder);
      });
      const players = rows.map((r) => ({
        id: r.holder,
        ref: r.login && owner.get(r.login) === r.holder ? r.login : r.holder,
        name: r.displayName || r.login || r.holder,
        login: r.login || '',
        credits: r.authorCredits || 0,
        current: r.season || 0,
        total: r.allTime || 0,
        // Long gone with little banked (Kore decides, and clears it when they are next
        // paid): kept off the Penny lists, but their own page and medals stay.
        lapsed: r.lapsed === true
      }));
      korePeople = { board, players, byId: new Map(players.map((p) => [p.id, p])) };
    }
    return korePeople;
  }

  async function korePlayers() {
    return (await koreBoard()).players;
  }

  const sortLabel = (s) => s.replace(/^The\s+/i, '');

  // The cabinets and boards to show, in the order the GitHub list had them. Ids match
  // the GitHub file names but for capitals, so old links still open.
  function koreFormatList(summary) {
    const list = [];
    (summary.formats || []).filter((f) => !KORE_NOT_SHOWN.includes(f.id)).forEach((f) => {
      if ((f.medals || []).length) list.push({ id: f.id, format: f.id, label: f.name, type: 'medals' });
      (f.recordBoards || []).forEach((b) => list.push({
        id: `${f.id}${b.id.charAt(0).toUpperCase()}${b.id.slice(1)}`,
        format: f.id,
        board: b.id,
        label: b.label.includes(f.name) ? b.label : `${f.name}: ${b.label}`,
        type: 'leaderboard',
        order: b.order
      }));
    });
    return list.sort((a, b) => sortLabel(a.label).localeCompare(sortLabel(b.label)));
  }

  // The full list of formats, with rows read only for the ones needed: 'medals' (every
  // medal cabinet, for the Hall of Fame), 'all' (a player's page), or one format's id
  // (the first format if there is no such id).
  async function koreFormats(need) {
    const [people, summary] = await Promise.all([koreBoard(), koreSummary('formats')]);
    const list = koreFormatList(summary);
    if (!list.length) throw new Error('No formats in the ledger');
    const one = list.find((f) => f.id.toLowerCase() === String(need).toLowerCase()) || list[0];
    const person = (r) => {
      const p = people.byId.get(r.holder);
      const old = r.holder.replace(/^legacy:/, '');
      return { id: r.holder, ref: p ? p.ref : old, name: p ? p.name : r.displayName || old };
    };
    return Promise.all(list.map(async (f) => {
      const wanted = need === 'all' || (need === 'medals' ? f.type === 'medals' : f === one);
      if (!wanted) return Object.assign({}, f, { rows: [] });
      try {
        if (f.type === 'medals') {
          const { rows } = await koreSummary(`medals_${f.format}`, { rows: [] });
          return Object.assign({}, f, {
            rows: rows.map((r) => Object.assign(person(r), { gold: r.gold, silver: r.silver, bronze: r.bronze, lobby: r.lobby }))
          });
        }
        const { boards } = await koreSummary(`records_${f.format}`, { boards: [] });
        const board = boards.find((b) => b.id === f.board);
        return Object.assign({}, f, {
          rows: (board ? board.rows : []).map((r) => {
            const who = person(r);
            const shared = r.sharedNames || [];
            return Object.assign(who, {
              name: [who.name].concat(shared).join(' & '), // a pair who played as one
              shared,
              score: r.value,
              label: r.label
            });
          })
        });
      } catch (error) {
        console.warn(`Could not load ${f.label}`, error);
        return Object.assign({}, f, { rows: [], error });
      }
    }));
  }

  const seasonName = (id) => (/^S\d+$/.test(id) ? `Season ${id.slice(1)}` : 'Earlier seasons');

  function toReceipt(r, formatNames) {
    const lines = r.lines || [];
    // Only a game has a format. An award or a correction is titled by its own reason
    // ("Raid reward"), which its line then has no need to repeat.
    const title = r.format ? formatNames.get(r.format) || r.format
      : lines.some((l) => l.kind === 'migration') ? 'Carried in'
      : (lines[0] && lines[0].reason) || 'Correction';
    return {
      title,
      season: seasonName(r.seasonId),
      at: r.createdAt,
      total: r.total,
      reversed: !!r.reversed,
      lines: lines.filter((l) => r.format || l.reason !== title).map((l) => ({ amount: l.amount, reason: l.reason }))
    };
  }

  // A player's receipts, newest first, a page at a time (a read each). `after` is the
  // `next` of the page before; `next` is null at the end. They are the public copies in
  // pennyReceipts/{holder}/items: the ledger's own settlements are private, since they
  // say who made a correction and why.
  function koreReceipts(holder, after) {
    return koreCached(`receipts:${holder}:${after ? after[1].referenceValue : ''}`, async () => {
      const query = {
        from: [{ collectionId: 'items' }],
        // Two receipts can share a time (the import's do), so the id settles the order.
        orderBy: ['createdAt', '__name__'].map((fieldPath) => ({ field: { fieldPath }, direction: 'DESCENDING' })),
        limit: RECEIPTS_PAGE
      };
      if (after) query.startAt = { values: after, before: false };
      const [res, summary] = await Promise.all([
        fetchWithTimeout(`${KORE_LEDGER}/pennyReceipts/${encodeURIComponent(holder)}:runQuery`, 15000,
          { method: 'POST', body: JSON.stringify({ structuredQuery: query }) }),
        koreSummary('formats')
      ]);
      const docs = (await res.json()).map((r) => r.document).filter(Boolean);
      const formatNames = new Map((summary.formats || []).map((f) => [f.id, f.name]));
      const last = docs[docs.length - 1];
      return {
        receipts: docs.map((d) => toReceipt(plainFields(d.fields), formatNames)),
        next: docs.length === RECEIPTS_PAGE ? [last.fields.createdAt, { referenceValue: last.name }] : null
      };
    });
  }

  // ---------- Penny Bank: which source ----------

  // This tab's preview (?pennys=), if there is one. It is taken out of the address, so a
  // copied link never carries it.
  function previewSource() {
    const key = 'gn:penny-preview';
    const params = new URLSearchParams(location.search);
    const asked = params.get('pennys');
    const known = (name) => (name === 'github' || name === 'kore' ? name : null);
    if (asked !== null) {
      params.delete('pennys');
      const qs = params.toString();
      history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
    }
    try {
      if (asked === null) return known(sessionStorage.getItem(key));
      if (known(asked)) sessionStorage.setItem(key, asked);
      else sessionStorage.removeItem(key);
    } catch (e) { /* no storage: the preview lasts for this page only */ }
    return known(asked);
  }

  const preview = previewSource();
  const useKore = (preview || PENNY_SOURCE) === 'kore';

  // A preview always says so, on the pages that show Pennys.
  if (preview && preview !== PENNY_SOURCE && document.querySelector('#mini-board, #player-names')) {
    const note = document.createElement('p');
    note.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;margin:0;padding:8px 14px;border-radius:999px;background:var(--gold);color:var(--bg-2);font-size:14px;font-weight:700';
    note.textContent = `Preview: Pennys from ${useKore ? "Kore's ledger" : 'the GitHub files'}. `;
    const stop = document.createElement('a');
    stop.href = `${location.pathname}?pennys=off`;
    stop.textContent = 'Stop';
    stop.style.cssText = 'color:inherit;text-decoration:underline';
    note.appendChild(stop);
    document.body.appendChild(note);
  }

  GN.data = {
    KORE_ART,
    KORE_FORMATS,
    MEDAL_TYPES,
    PENNY_FORMATS,
    getSeasons,
    getSeasonEpisodes,
    getLatestEpisode,
    getPlayers: useKore ? korePlayers : githubPlayers,
    getFormats: useKore ? koreFormats : githubFormats,
    // The GitHub files are read ahead; Kore's cost a read each, so only as needed.
    formatsReadAhead: !useKore,
    getReceipts: useKore && PENNY_RECEIPTS ? koreReceipts : null,
    getKoreFormats
  };
})();
