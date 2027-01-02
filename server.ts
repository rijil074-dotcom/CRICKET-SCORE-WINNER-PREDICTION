import express from 'express';
import fs from 'fs';
import path from 'path';
import { calculateModelA, calculateModelB } from './src/lib/models.ts';
import type { ModelBResult } from './src/lib/models.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const POLL_INTERVAL_MS = 15_000;
const LIST_URL = 'https://sportscore.com/api/widget/matches/?sport=cricket&limit=30';
const DETAIL_BY_SLUG_URL = (slug: string) =>
  `https://sportscore.com/api/widget/match/?sport=cricket&slug=${encodeURIComponent(slug)}`;

const SLUG_REGEX = /^[a-z0-9-]{1,120}$/i;
const PROJECTION_CHECKPOINT_OVERS = [
  5, 10, 15, 20, 25, 30, 35, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49,
] as const;
const CHECKPOINT_SET = new Set<number>(PROJECTION_CHECKPOINT_OVERS);

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'match-history.json');

interface RawObject {
  [key: string]: unknown;
}

interface ProjectedScoreCheckpoint {
  over: number;
  runs: number;
  wickets: number;
  projected: number;
}

interface ServerMatchLock {
  matchId: string;
  matchTitle: string;
  lastUpdatedAt: string;
  lastCompletedOverScore?: number;
  lastCompletedOver?: number;
  lastCompletedOverRuns?: number;
  lastCompletedOverWickets?: number;
  lastLiveScore?: number;
  lastLiveOver?: number;
  lastLiveRuns?: number;
  lastLiveWickets?: number;
  frozenScore?: number;
  frozenAtOver?: number;
  frozenAtRuns?: number;
  frozenAtWickets?: number;
  isFirstInningsLocked: boolean;
  firstInningsCheckpoints: Record<number, ProjectedScoreCheckpoint>;
  frozenWinnerCall?: ModelBResult;
  frozenWinnerAtOver?: number;
  frozenWinnerRuns?: number;
  frozenWinnerWickets?: number;
  lastWinnerText?: string;
  winnerStreakOver?: number;
  winnerStreakRuns?: number;
  winnerStreakWickets?: number;
  winnerStreakInitializedFromWorm?: boolean;
  isMatchLocked: boolean;
}

type StoreMap = Record<string, ServerMatchLock>;

let store: StoreMap = {};
let lastPollAt: string | null = null;
let isPolling = false;

function asObj(val: unknown): RawObject | null {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as RawObject) : null;
}

function asArr(val: unknown): unknown[] {
  return Array.isArray(val) ? val : [];
}

function asStr(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return fallback;
}

function asNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function extractSlugFromUrl(url: string): string {
  const parts = url.split('/').filter(Boolean);
  const candidate = parts[parts.length - 1] ?? '';
  return SLUG_REGEX.test(candidate) ? candidate : '';
}

function getInningsObj(rawList: unknown): { runs: number; wickets: number; overs: number } {
  const first = asObj(asArr(rawList)[0]);
  if (!first) return { runs: 0, wickets: 0, overs: 0 };
  return {
    runs: asNum(first.runs, 0),
    wickets: asNum(first.wickets, 0),
    overs: asNum(first.overs, 0),
  };
}

function isOdiMatch(item: RawObject): boolean {
  const comp = asStr(item.competition || item.competition_slug || item.tournament_name || item.league_name);
  const haystack = [
    comp,
    asStr(item.name),
    asStr(item.format),
    asStr(item.type),
    asStr(item.status_text),
    asStr(item.url),
  ]
    .join(' ')
    .toLowerCase();

  const hInn = getInningsObj(item.home_innings);
  const aInn = getInningsObj(item.away_innings);

  if (
    /\b(t20|t20i|t10|twenty20|wt20|wt20i|big bash|bbl|ipl|psl|cpl|bpl|sa20|ilt20|super smash|test|4-day|4 day|four day|first-class|ranji|sheffield|plunket|county championship|hundred|premier league|melbourne super league)\b/.test(
      haystack,
    )
  ) {
    return false;
  }
  if (hInn.overs > 50.5 || aInn.overs > 50.5) return false;
  if (
    /\b(odi|odis|wodi|wodis|yodi|yodis|one day|one-day|50 over|50-over|list a|world cup|champions trophy|women's championship|youth odi|u19|under-19|under 19|vijay hazare|ford trophy|marsh cup|one-day cup|metro bank)\b/.test(
      haystack,
    )
  ) {
    return true;
  }
  const maxOv = Math.max(hInn.overs, aInn.overs);
  return maxOv > 20 && maxOv <= 50;
}

function sampleRunsAtOver(runsArr: number[], targetOver: number, totalOvers: number): number {
  if (!runsArr.length || totalOvers <= 0) return 0;
  const ratio = Math.max(0, Math.min(1, targetOver / totalOvers));
  const idx = Math.min(runsArr.length - 1, Math.round((runsArr.length - 1) * ratio));
  return Math.max(0, asNum(runsArr[idx], 0));
}

function loadStoreFromDisk(): void {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreMap;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      store = parsed;
    }
  } catch (err) {
    console.warn('Could not load match history from disk:', err instanceof Error ? err.message : String(err));
  }
}

function saveStoreToDisk(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const keys = Object.keys(store);
    if (keys.length > 100) {
      const sorted = keys
        .map((k) => ({ k, t: store[k].lastUpdatedAt || '' }))
        .sort((a, b) => a.t.localeCompare(b.t));
      const trimmed: StoreMap = {};
      for (const entry of sorted.slice(-100)) {
        trimmed[entry.k] = store[entry.k];
      }
      store = trimmed;
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.warn('Could not save match history to disk:', err instanceof Error ? err.message : String(err));
  }
}

function extractManhattanAt10AndLast3(
  item: RawObject,
  inningNum: 1 | 2,
): { scoreAt10?: number; runsLast3Overs?: number } {
  const manhattanInnings = asArr(asObj(item.cricket_manhattan)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];
  const found = manhattanInnings.find((w) => asNum(w.inning) === inningNum);
  const oversArr = asArr(found?.overs)
    .map(asObj)
    .filter(Boolean) as RawObject[];
  if (oversArr.length === 0) return {};

  const sorted = [...oversArr].sort((a, b) => asNum(a.over) - asNum(b.over));
  const scoreAt10 =
    sorted.length >= 10
      ? sorted
          .filter((o) => asNum(o.over) <= 10)
          .reduce((sum, o) => sum + asNum(o.runs, 0), 0)
      : undefined;
  const runsLast3Overs =
    sorted.length >= 3
      ? sorted.slice(-3).reduce((sum, o) => sum + asNum(o.runs, 0), 0)
      : undefined;
  return { scoreAt10, runsLast3Overs };
}

function detectIsAwayFirst(
  src: RawObject,
  item: RawObject,
  hInn: { runs: number; wickets: number; overs: number },
  aInn: { runs: number; wickets: number; overs: number },
): boolean {
  const statusText = asStr(src.status_text ?? item.status_text).toLowerCase();
  const homeHasData = hInn.overs > 0 || hInn.runs > 0;
  const awayHasData = aInn.overs > 0 || aInn.runs > 0;

  if (awayHasData && !homeHasData) return true;
  if (homeHasData && !awayHasData) return false;

  const wormInnings = asArr(asObj(src.cricket_worm ?? item.cricket_worm)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];
  const firstWorm = wormInnings.find((w) => asNum(w.inning) === 1);
  if (firstWorm) {
    const wormTeam = asStr(firstWorm.team).toLowerCase();
    if (wormTeam === 'away') return true;
    if (wormTeam === 'home') return false;
  }

  if (awayHasData && homeHasData) {
    if (statusText.includes('1st innings (home)')) return true;
    if (statusText.includes('1st innings (away)')) return false;
    if (statusText.includes('2nd innings (home)')) return true;
    if (statusText.includes('2nd innings (away)')) return false;

    const awayDone = aInn.overs >= 50 || aInn.wickets >= 10;
    const homeDone = hInn.overs >= 50 || hInn.wickets >= 10;
    if (awayDone && !homeDone) return true;
    if (homeDone && !awayDone) return false;

    const winnerKey = asStr(src.winner ?? item.winner).toLowerCase();
    const resultText = asStr(src.result_text ?? item.result_text).toLowerCase();
    if (winnerKey === 'home' && resultText.includes('wicket')) return true;
    if (winnerKey === 'away' && resultText.includes('run')) return true;
    if (winnerKey === 'away' && resultText.includes('wicket')) return false;
    if (winnerKey === 'home' && resultText.includes('run')) return false;
    if (aInn.overs >= 50 && hInn.overs < 50 && hInn.runs > aInn.runs) return true;
    if (hInn.overs >= 50 && aInn.overs < 50 && aInn.runs > hInn.runs) return false;
  }

  return statusText.includes('1st innings (away)');
}

function updateMatchRecord(item: RawObject, detail?: RawObject): boolean {
  const src = detail ?? item;
  const slug = extractSlugFromUrl(asStr(src.url || item.url));
  if (!slug || slug === 'constructor' || slug === 'prototype') return false;

  const homeName = asStr(src.home ?? item.home, 'HOME').toUpperCase();
  const awayName = asStr(src.away ?? item.away, 'AWAY').toUpperCase();
  const hInn = getInningsObj(src.home_innings ?? item.home_innings);
  const aInn = getInningsObj(src.away_innings ?? item.away_innings);

  const status = asStr(src.status ?? item.status).toLowerCase();
  const statusText = asStr(src.status_text ?? item.status_text).toLowerCase();
  const isFinished = status === 'finished' || statusText === 'finished';
  const isBreak = statusText.includes('break');
  const isAwayFirst = detectIsAwayFirst(src, item, hInn, aInn);

  const firstTeam = isAwayFirst ? awayName : homeName;
  const secondTeam = isAwayFirst ? homeName : awayName;
  const chaseTeam = secondTeam;
  const firstScore = isAwayFirst ? aInn : hInn;
  const chaseScore = isAwayFirst ? hInn : aInn;
  const venue = asStr(src.country ?? item.country ?? src.competition ?? item.competition);

  const firstDone =
    isFinished ||
    isBreak ||
    statusText.includes('2nd innings') ||
    chaseScore.overs > 0 ||
    chaseScore.runs > 0 ||
    firstScore.wickets >= 10 ||
    firstScore.overs >= 50;

  const target = firstScore.runs + 1;
  const matchDone =
    isFinished ||
    (chaseScore.runs >= target && firstScore.runs > 0) ||
    chaseScore.wickets >= 10 ||
    chaseScore.overs >= 50;

  const expectedTitle = `${firstTeam} v ${chaseTeam}`;
  const nowIso = new Date().toISOString();
  const prevStored = Object.prototype.hasOwnProperty.call(store, slug) ? store[slug] : undefined;
  const existing: ServerMatchLock =
    prevStored && prevStored.matchTitle === expectedTitle
      ? prevStored
      : {
          matchId: slug,
          matchTitle: expectedTitle,
          lastUpdatedAt: nowIso,
          isFirstInningsLocked: false,
          firstInningsCheckpoints: {},
          isMatchLocked: false,
        };

  let changed = Boolean(prevStored && prevStored.matchTitle !== expectedTitle);

  // 1. Backfill from cricket_worm when available (released by SportScore when match ends)
  const wormInnings = asArr(asObj(src.cricket_worm)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];

  if (wormInnings.length > 0) {
    const firstWorm =
      wormInnings.find((w) => asNum(w.inning) === 1) ??
      wormInnings.find((w) => asStr(w.team).toLowerCase() === (isAwayFirst ? 'away' : 'home'));
    const secondWorm =
      wormInnings.find((w) => asNum(w.inning) === 2) ??
      wormInnings.find((w) => asStr(w.team).toLowerCase() === (isAwayFirst ? 'home' : 'away'));

    const firstRunsArr = asArr(firstWorm?.runs).map((n) => asNum(n, 0));
    if (firstRunsArr.length >= 10 && firstScore.overs >= 5) {
      const scoreAt10 = sampleRunsAtOver(firstRunsArr, 10, firstScore.overs);
      const maxWhole = Math.min(49, Math.floor(firstScore.overs));
      for (const ov of PROJECTION_CHECKPOINT_OVERS) {
        if (ov > maxWhole || existing.firstInningsCheckpoints[ov]) continue;
        const runs = sampleRunsAtOver(firstRunsArr, ov, firstScore.overs);
        const prev3 = sampleRunsAtOver(firstRunsArr, Math.max(0, ov - 3), firstScore.overs);
        const wickets = Math.min(
          9,
          Math.round(firstScore.wickets * (ov / Math.max(1, firstScore.overs))),
        );
        const modelA = calculateModelA({
          overs: ov,
          runs,
          wickets,
          scoreAt10: ov >= 10 ? scoreAt10 : undefined,
          runsLast3Overs: Math.max(0, runs - prev3),
          venue,
        });
        if (modelA) {
          existing.firstInningsCheckpoints[ov] = {
            over: ov,
            runs,
            wickets,
            projected: modelA.projectedScore,
          };
          changed = true;
        }
      }
    }

    const chaseRunsArr = asArr(secondWorm?.runs).map((n) => asNum(n, 0));
    if (
      !existing.winnerStreakInitializedFromWorm &&
      chaseRunsArr.length >= 10 &&
      chaseScore.overs >= 5 &&
      firstScore.runs > 0
    ) {
      const lastOv = Math.min(49, Math.floor(chaseScore.overs));
      let prevCall: string | null = null;
      let curOver = 5;
      let curRuns = 0;
      let curWkts = 0;
      let lastModelB: ModelBResult | undefined;

      for (let ov = 5; ov <= lastOv; ov++) {
        const rAtOv = sampleRunsAtOver(chaseRunsArr, ov, chaseScore.overs);
        const wAtOv = Math.min(
          9,
          Math.round(chaseScore.wickets * (ov / Math.max(1, chaseScore.overs))),
        );
        const mb = calculateModelB({
          overs: ov,
          runs: rAtOv,
          wickets: wAtOv,
          target,
          battingFirstTeam: firstTeam,
          chasingTeam: chaseTeam,
        });
        if (mb.winnerText !== prevCall) {
          prevCall = mb.winnerText;
          curOver = ov;
          curRuns = rAtOv;
          curWkts = wAtOv;
        }
        lastModelB = mb;
      }

      existing.winnerStreakOver = curOver;
      existing.winnerStreakRuns = curRuns;
      existing.winnerStreakWickets = curWkts;
      existing.lastWinnerText = prevCall ?? undefined;
      if (lastModelB && matchDone) existing.frozenWinnerCall = lastModelB;
      existing.winnerStreakInitializedFromWorm = true;
      changed = true;
    }
  }

  // 2. Track live Model A checkpoints & final pre-end lock
  if (!existing.isFirstInningsLocked) {
    if (!firstDone && firstScore.overs >= 5) {
      const manStats = extractManhattanAt10AndLast3(src, 1);
      const cp10 = existing.firstInningsCheckpoints[10];
      const modelA = calculateModelA({
        overs: firstScore.overs,
        runs: firstScore.runs,
        wickets: firstScore.wickets,
        scoreAt10: manStats.scoreAt10 ?? cp10?.runs,
        runsLast3Overs: manStats.runsLast3Overs,
        venue,
      });

      if (modelA) {
        const currentOverWhole = Math.floor(firstScore.overs);
        const ballsPart = Math.round((firstScore.overs - currentOverWhole) * 10);
        const isCompletedOver = ballsPart === 0;

        if (
          existing.lastLiveScore !== modelA.projectedScore ||
          existing.lastLiveOver !== firstScore.overs
        ) {
          existing.lastLiveScore = modelA.projectedScore;
          existing.lastLiveOver = firstScore.overs;
          existing.lastLiveRuns = firstScore.runs;
          existing.lastLiveWickets = firstScore.wickets;
          changed = true;
        }

        if (
          currentOverWhole < 50 &&
          ((isCompletedOver &&
            (existing.lastCompletedOver === undefined || currentOverWhole > existing.lastCompletedOver)) ||
            existing.lastCompletedOver === undefined)
        ) {
          existing.lastCompletedOverScore = modelA.projectedScore;
          existing.lastCompletedOver = currentOverWhole;
          existing.lastCompletedOverRuns = firstScore.runs;
          existing.lastCompletedOverWickets = firstScore.wickets;
          changed = true;
        }

        if (CHECKPOINT_SET.has(currentOverWhole)) {
          const prev = existing.firstInningsCheckpoints[currentOverWhole];
          if (
            !prev ||
            (isCompletedOver &&
              (prev.runs !== firstScore.runs ||
                prev.wickets !== firstScore.wickets ||
                prev.projected !== modelA.projectedScore))
          ) {
            existing.firstInningsCheckpoints[currentOverWhole] = {
              over: currentOverWhole,
              runs: firstScore.runs,
              wickets: firstScore.wickets,
              projected: modelA.projectedScore,
            };
            changed = true;
          }
        }
      }
    } else if (firstDone) {
      const lockValue = existing.lastCompletedOverScore ?? existing.lastLiveScore;
      if (lockValue !== undefined) {
        existing.frozenScore = lockValue;
        existing.frozenAtOver = existing.lastCompletedOver ?? existing.lastLiveOver;
        existing.frozenAtRuns = existing.lastCompletedOverRuns ?? existing.lastLiveRuns;
        existing.frozenAtWickets = existing.lastCompletedOverWickets ?? existing.lastLiveWickets;
      }
      existing.isFirstInningsLocked = true;
      changed = true;
    }
  }

  // 3. Track live Model B unbroken winner flip streak
  if ((chaseScore.overs >= 5 || matchDone) && firstScore.runs > 0 && !existing.isMatchLocked) {
    if (!matchDone && chaseScore.overs >= 5) {
      const modelB = calculateModelB({
        overs: chaseScore.overs,
        runs: chaseScore.runs,
        wickets: chaseScore.wickets,
        target,
        battingFirstTeam: firstTeam,
        chasingTeam: chaseTeam,
      });

      const wholeOv = Math.floor(chaseScore.overs);
      const ballsPart = Math.round((chaseScore.overs - wholeOv) * 10);
      const ordinalOver = ballsPart === 0 ? wholeOv : wholeOv + 1;

      if (
        existing.lastWinnerText !== modelB.winnerText ||
        existing.winnerStreakOver === undefined
      ) {
        existing.lastWinnerText = modelB.winnerText;
        existing.winnerStreakOver = Math.min(49, Math.max(5, ordinalOver));
        existing.winnerStreakRuns = chaseScore.runs;
        existing.winnerStreakWickets = chaseScore.wickets;
      }

      existing.frozenWinnerCall = modelB;
      existing.frozenWinnerAtOver = chaseScore.overs;
      existing.frozenWinnerRuns = chaseScore.runs;
      existing.frozenWinnerWickets = chaseScore.wickets;
      changed = true;
    } else if (matchDone) {
      existing.isMatchLocked = true;
      changed = true;
    }
  }

  if (changed || !store[slug]) {
    existing.matchTitle = `${firstTeam} v ${chaseTeam}`;
    existing.lastUpdatedAt = nowIso;
    store[slug] = existing;
    return true;
  }
  return false;
}

async function pollSportScoreServer(): Promise<void> {
  if (isPolling) return;
  isPolling = true;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(LIST_URL, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) return;

    const json = (await res.json()) as RawObject;
    const listRaw = asArr(json.matches ?? json.data ?? json.events);
    const items = listRaw.map(asObj).filter(Boolean) as RawObject[];
    const odiItems = items.filter(isOdiMatch);

    let dirty = false;
    for (const item of odiItems) {
      const slug = extractSlugFromUrl(asStr(item.url));
      const status = asStr(item.status).toLowerCase();
      const statusText = asStr(item.status_text).toLowerCase();
      const isLiveOrBreak =
        status === 'live' || status === 'inprogress' || statusText.includes('innings') || statusText.includes('break');
      const isFinished = status === 'finished' || statusText === 'finished';

      // Always record list-level progress first
      if (updateMatchRecord(item)) dirty = true;

      // Fetch detail for live/break matches or finished matches not yet backfilled with cricket_worm
      const needsDetail =
        Boolean(slug) &&
        (isLiveOrBreak || (isFinished && !store[slug]?.winnerStreakInitializedFromWorm));

      if (needsDetail && slug) {
        try {
          const detCtrl = new AbortController();
          const detTimer = setTimeout(() => detCtrl.abort(), 6000);
          const detRes = await fetch(DETAIL_BY_SLUG_URL(slug), {
            signal: detCtrl.signal,
            cache: 'no-store',
          });
          clearTimeout(detTimer);
          if (detRes.ok) {
            const detJson = (await detRes.json()) as RawObject;
            const detail = asObj(detJson.match ?? detJson.data ?? detJson);
            if (detail && updateMatchRecord(item, detail)) {
              dirty = true;
            }
          }
        } catch {
          // keep polling remaining matches
        }
      }
    }

    lastPollAt = new Date().toISOString();
    if (dirty) saveStoreToDisk();
  } catch (err) {
    console.warn('SportScore background poll failed:', err instanceof Error ? err.message : String(err));
  } finally {
    isPolling = false;
  }
}

async function startServer(): Promise<void> {
  loadStoreFromDisk();

  const app = express();
  app.disable('x-powered-by');

  // Public read-only health & history endpoints
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      trackedMatches: Object.keys(store).length,
      lastPollAt,
    });
  });

  app.get('/api/history', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      updatedAt: lastPollAt,
      records: store,
    });
  });

  app.get('/api/history/:matchId', (req, res) => {
    const matchId = asStr(req.params.matchId);
    if (!SLUG_REGEX.test(matchId)) {
      res.status(400).json({ ok: false, error: 'Invalid match ID' });
      return;
    }
    const record = Object.prototype.hasOwnProperty.call(store, matchId) ? store[matchId] : null;
    if (!record) {
      res.status(404).json({ ok: false, error: 'Match history not found' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, matchId, record });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      if (path.extname(req.path)) {
        res.status(404).send('Not Found');
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  // Start background SportScore recorder immediately on server boot (even before any viewer opens the site)
  pollSportScoreServer();
  setInterval(pollSportScoreServer, POLL_INTERVAL_MS);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RMPS Cricket Live server listening on http://localhost:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
