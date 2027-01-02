import { MatchData, ProjectedScoreCheckpoint } from '../types/cricket';
import { calculateModelA, calculateModelB, ModelBResult } from './models';

const LOCK_STORAGE_KEY = 'rmps_locked_predictions_v2';

export const PROJECTION_CHECKPOINT_OVERS = [
  5, 10, 15, 20, 25, 30, 35, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49,
] as const;

const CHECKPOINT_SET = new Set<number>(PROJECTION_CHECKPOINT_OVERS);

interface MatchProjectionLock {
  // Latest projection captured at the end of a completed over (< 50 overs, < 10 wickets)
  lastCompletedOverScore?: number;
  lastCompletedOver?: number;
  lastCompletedOverRuns?: number;
  lastCompletedOverWickets?: number;
  // Latest live projection before innings finished (fallback if match was first seen mid-over)
  lastLiveScore?: number;
  lastLiveOver?: number;
  lastLiveRuns?: number;
  lastLiveWickets?: number;
  // Permanently frozen once first innings ends
  frozenScore?: number;
  frozenAtOver?: number;
  frozenAtRuns?: number;
  frozenAtWickets?: number;
  isFirstInningsLocked: boolean;
  // Checkpoint history recorded live at 5,10,15,20,25,30,35,40 and 41..49
  firstInningsCheckpoints?: Record<number, ProjectedScoreCheckpoint>;

  // Second innings winner prediction frozen once match finishes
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

type LockStore = Record<string, MatchProjectionLock>;

function loadStore(): LockStore {
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LockStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStore(store: LockStore): void {
  try {
    const keys = Object.keys(store);
    // Keep only the latest 100 matches to stay well within storage limits
    if (keys.length > 100) {
      const trimmed: LockStore = {};
      for (const k of keys.slice(-100)) {
        trimmed[k] = store[k];
      }
      localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

function parseScoreString(score?: string): { runs: number; wickets: number } | null {
  if (!score) return null;
  const parts = score.split('/');
  if (parts.length !== 2) return null;
  const runs = parseInt(parts[0], 10);
  const wickets = parseInt(parts[1], 10);
  if (!Number.isFinite(runs) || !Number.isFinite(wickets)) return null;
  return { runs, wickets };
}

export function isFirstInningsFinished(match: MatchData): boolean {
  return (
    match.phase === 'innings_break' ||
    match.phase === 'second_innings' ||
    match.phase === 'completed' ||
    Boolean(match.firstInnings.isCompleted) ||
    match.firstInnings.wickets >= 10 ||
    match.firstInnings.overs >= 50
  );
}

export interface ServerMatchLock {
  matchId?: string;
  matchTitle?: string;
  lastUpdatedAt?: string;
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
  isFirstInningsLocked?: boolean;
  firstInningsCheckpoints?: Record<string | number, ProjectedScoreCheckpoint>;
  frozenWinnerCall?: ModelBResult;
  frozenWinnerAtOver?: number;
  frozenWinnerRuns?: number;
  frozenWinnerWickets?: number;
  lastWinnerText?: string;
  winnerStreakOver?: number;
  winnerStreakRuns?: number;
  winnerStreakWickets?: number;
  winnerStreakInitializedFromWorm?: boolean;
  isMatchLocked?: boolean;
}

/**
 * Merges server-recorded match history into localStorage so late-joining viewers
 * immediately see every checkpoint (5..40 step 5, 41..49 step 1) and the true flip over
 * recorded on the server before they opened the page.
 */
export function mergeServerHistory(records: Record<string, ServerMatchLock>): boolean {
  if (!records || typeof records !== 'object') return false;
  const store = loadStore();
  let changed = false;

  for (const [matchId, srv] of Object.entries(records)) {
    if (!srv || typeof srv !== 'object') continue;
    const local: MatchProjectionLock = store[matchId] ?? {
      isFirstInningsLocked: false,
      isMatchLocked: false,
    };

    // Merge first-innings checkpoint history (prefer server checkpoints to fill all earlier overs)
    if (srv.firstInningsCheckpoints && typeof srv.firstInningsCheckpoints === 'object') {
      const mergedCps: Record<number, ProjectedScoreCheckpoint> = {
        ...(local.firstInningsCheckpoints ?? {}),
      };
      for (const [ovKey, cp] of Object.entries(srv.firstInningsCheckpoints)) {
        const ov = Number(ovKey);
        if (!CHECKPOINT_SET.has(ov) || !cp) continue;
        const prev = mergedCps[ov];
        if (!prev) {
          mergedCps[ov] = cp;
          changed = true;
        }
      }
      local.firstInningsCheckpoints = mergedCps;
    }

    // Adopt server's frozen first-innings lock if local does not have one yet
    if (srv.isFirstInningsLocked && !local.isFirstInningsLocked) {
      if (srv.frozenScore !== undefined) local.frozenScore = srv.frozenScore;
      if (srv.frozenAtOver !== undefined) local.frozenAtOver = srv.frozenAtOver;
      if (srv.frozenAtRuns !== undefined) local.frozenAtRuns = srv.frozenAtRuns;
      if (srv.frozenAtWickets !== undefined) local.frozenAtWickets = srv.frozenAtWickets;
      local.isFirstInningsLocked = true;
      changed = true;
    }

    // Adopt server's last completed over / live fallback if earlier or missing
    if (
      srv.lastCompletedOverScore !== undefined &&
      (local.lastCompletedOver === undefined ||
        (srv.lastCompletedOver !== undefined && srv.lastCompletedOver > local.lastCompletedOver))
    ) {
      local.lastCompletedOverScore = srv.lastCompletedOverScore;
      local.lastCompletedOver = srv.lastCompletedOver;
      local.lastCompletedOverRuns = srv.lastCompletedOverRuns;
      local.lastCompletedOverWickets = srv.lastCompletedOverWickets;
      changed = true;
    }

    // Adopt server's winner streak when it was initialized from worm or started earlier / matches a flip
    if (
      srv.winnerStreakOver !== undefined &&
      srv.winnerStreakOver < 50 &&
      (local.winnerStreakOver === undefined ||
        (srv.winnerStreakInitializedFromWorm && !local.winnerStreakInitializedFromWorm) ||
        (srv.lastWinnerText &&
          srv.lastWinnerText === local.lastWinnerText &&
          srv.winnerStreakOver < local.winnerStreakOver))
    ) {
      local.winnerStreakOver = srv.winnerStreakOver;
      local.winnerStreakRuns = srv.winnerStreakRuns;
      local.winnerStreakWickets = srv.winnerStreakWickets;
      if (srv.lastWinnerText) local.lastWinnerText = srv.lastWinnerText;
      if (srv.winnerStreakInitializedFromWorm) local.winnerStreakInitializedFromWorm = true;
      changed = true;
    }

    if (srv.isMatchLocked && !local.isMatchLocked) {
      if (srv.frozenWinnerCall) local.frozenWinnerCall = srv.frozenWinnerCall;
      if (srv.frozenWinnerAtOver !== undefined) local.frozenWinnerAtOver = srv.frozenWinnerAtOver;
      if (srv.frozenWinnerRuns !== undefined) local.frozenWinnerRuns = srv.frozenWinnerRuns;
      if (srv.frozenWinnerWickets !== undefined) local.frozenWinnerWickets = srv.frozenWinnerWickets;
      local.isMatchLocked = true;
      changed = true;
    }

    store[matchId] = local;
  }

  if (changed) saveStore(store);
  return changed;
}

export function isMatchFinished(match: MatchData): boolean {
  if (match.phase === 'completed') return true;
  if (!match.secondInnings) return false;
  const target = match.target ?? match.firstInnings.runs + 1;
  return (
    Boolean(match.secondInnings.isCompleted) ||
    match.secondInnings.runs >= target ||
    match.secondInnings.wickets >= 10 ||
    match.secondInnings.overs >= 50
  );
}

/**
 * Records live Model A projected score at the end of every completed over and checkpoint over
 * (5,10,15,20,25,30,35,40,41..49), permanently freezing the final pre-end call once the innings ends.
 * Tracks Model B winner call unbroken streak over so "Updated on Xth over" only changes on a real flip.
 */
export function recordMatchPredictions(match: MatchData): MatchProjectionLock {
  const store = loadStore();
  const existing: MatchProjectionLock = store[match.id] ?? {
    isFirstInningsLocked: false,
    isMatchLocked: false,
  };

  let changed = false;
  const firstDone = isFirstInningsFinished(match);

  // Merge any worm-derived first-innings checkpoints for overs not already recorded live
  if (match.firstInningsHistory && match.firstInningsHistory.length > 0) {
    const map: Record<number, ProjectedScoreCheckpoint> = {
      ...(existing.firstInningsCheckpoints ?? {}),
    };
    for (const cp of match.firstInningsHistory) {
      if (CHECKPOINT_SET.has(cp.over) && !map[cp.over]) {
        map[cp.over] = cp;
        changed = true;
      }
    }
    existing.firstInningsCheckpoints = map;
  }

  // 1. Track First Innings Projected Score BEFORE the innings ends
  if (!existing.isFirstInningsLocked) {
    if (!firstDone && match.firstInnings.overs >= 5) {
      const modelA = calculateModelA({
        overs: match.firstInnings.overs,
        runs: match.firstInnings.runs,
        wickets: match.firstInnings.wickets,
        scoreAt10: match.firstInnings.scoreAt10,
        venue: match.venue,
        battingIndex: match.firstInnings.battingIndex,
        bowlingIndex: match.firstInnings.bowlingIndex,
        runsLast3Overs: match.firstInnings.runsLast3Overs,
      });

      if (modelA) {
        const currentOverWhole = Math.floor(match.firstInnings.overs);
        const ballsPart = Math.round((match.firstInnings.overs - currentOverWhole) * 10);

        if (
          existing.lastLiveScore !== modelA.projectedScore ||
          existing.lastLiveOver !== match.firstInnings.overs
        ) {
          existing.lastLiveScore = modelA.projectedScore;
          existing.lastLiveOver = match.firstInnings.overs;
          existing.lastLiveRuns = match.firstInnings.runs;
          existing.lastLiveWickets = match.firstInnings.wickets;
          changed = true;
        }

        const isCompletedOver = ballsPart === 0;
        if (
          isCompletedOver &&
          currentOverWhole < 50 &&
          (existing.lastCompletedOver === undefined || currentOverWhole > existing.lastCompletedOver)
        ) {
          existing.lastCompletedOverScore = modelA.projectedScore;
          existing.lastCompletedOver = currentOverWhole;
          existing.lastCompletedOverRuns = match.firstInnings.runs;
          existing.lastCompletedOverWickets = match.firstInnings.wickets;
          changed = true;
        } else if (existing.lastCompletedOver === undefined && currentOverWhole < 50) {
          existing.lastCompletedOverScore = modelA.projectedScore;
          existing.lastCompletedOver = currentOverWhole;
          existing.lastCompletedOverRuns = match.firstInnings.runs;
          existing.lastCompletedOverWickets = match.firstInnings.wickets;
          changed = true;
        }

        // Snapshot exact checkpoint overs (5,10,15..40,41..49)
        if (CHECKPOINT_SET.has(currentOverWhole)) {
          const map: Record<number, ProjectedScoreCheckpoint> = {
            ...(existing.firstInningsCheckpoints ?? {}),
          };
          if (!map[currentOverWhole] || isCompletedOver) {
            const prev = map[currentOverWhole];
            if (
              !prev ||
              prev.runs !== match.firstInnings.runs ||
              prev.wickets !== match.firstInnings.wickets ||
              prev.projected !== modelA.projectedScore
            ) {
              map[currentOverWhole] = {
                over: currentOverWhole,
                runs: match.firstInnings.runs,
                wickets: match.firstInnings.wickets,
                projected: modelA.projectedScore,
              };
              existing.firstInningsCheckpoints = map;
              changed = true;
            }
          }
        }
      }
    } else if (firstDone) {
      const lockValue =
        existing.lastCompletedOverScore ??
        existing.lastLiveScore ??
        match.firstInnings.lockedProjectedScore;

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

  // 2. Track Second Innings Winner Prediction BEFORE the match ends
  if (match.secondInnings && !existing.isMatchLocked) {
    const target = match.target ?? match.firstInnings.runs + 1;
    const matchDone = isMatchFinished(match);

    if (!matchDone && match.secondInnings.overs >= 5) {
      const modelB = calculateModelB({
        overs: match.secondInnings.overs,
        runs: match.secondInnings.runs,
        wickets: match.secondInnings.wickets,
        target,
        battingFirstTeam: match.firstInnings.teamName,
        chasingTeam: match.secondInnings.teamName,
      });

      // Seed unbroken streak start over from SportScore cricket_worm once (crucial if opened mid-chase!)
      if (
        match.winnerStreakOver !== undefined &&
        match.winnerStreakOver < 50 &&
        !existing.winnerStreakInitializedFromWorm
      ) {
        const parsedScore = parseScoreString(match.winnerStreakScore);
        existing.winnerStreakOver = Math.min(49, Math.max(5, match.winnerStreakOver));
        existing.winnerStreakRuns = parsedScore?.runs ?? match.secondInnings.runs;
        existing.winnerStreakWickets = parsedScore?.wickets ?? match.secondInnings.wickets;
        existing.lastWinnerText = modelB.winnerText;
        existing.winnerStreakInitializedFromWorm = true;
        changed = true;
      }

      const wholeOv = Math.floor(match.secondInnings.overs);
      const ballsPart = Math.round((match.secondInnings.overs - wholeOv) * 10);
      const ordinalOver = ballsPart === 0 ? wholeOv : wholeOv + 1;

      // ONLY reset "Updated on Xth over" when the predicted winner ACTUALLY FLIPS!
      if (
        existing.lastWinnerText !== modelB.winnerText ||
        existing.winnerStreakOver === undefined
      ) {
        existing.lastWinnerText = modelB.winnerText;
        existing.winnerStreakOver = Math.min(49, Math.max(5, ordinalOver));
        existing.winnerStreakRuns = match.secondInnings.runs;
        existing.winnerStreakWickets = match.secondInnings.wickets;
      }

      existing.frozenWinnerCall = modelB;
      existing.frozenWinnerAtOver = match.secondInnings.overs;
      existing.frozenWinnerRuns = match.secondInnings.runs;
      existing.frozenWinnerWickets = match.secondInnings.wickets;
      changed = true;
    } else if (matchDone) {
      // Seed final streak from worm if we only saw the match after finishing
      if (
        match.winnerStreakOver !== undefined &&
        match.winnerStreakOver < 50 &&
        existing.winnerStreakOver === undefined
      ) {
        const parsedScore = parseScoreString(match.winnerStreakScore);
        existing.winnerStreakOver = Math.min(49, Math.max(5, match.winnerStreakOver));
        existing.winnerStreakRuns = parsedScore?.runs ?? match.secondInnings.runs;
        existing.winnerStreakWickets = parsedScore?.wickets ?? match.secondInnings.wickets;
        existing.winnerStreakInitializedFromWorm = true;
      }
      existing.isMatchLocked = true;
      changed = true;
    }
  }

  if (changed && !match.isDemo) {
    store[match.id] = existing;
    saveStore(store);
  }

  return existing;
}

export function getLockedFirstInningsScore(match: MatchData): number | null {
  if (match.isDemo) {
    if (isFirstInningsFinished(match)) {
      return match.firstInnings.lockedProjectedScore ?? match.firstInnings.runs;
    }
    return null;
  }

  const lock = loadStore()[match.id];
  if (!lock) return match.firstInnings.lockedProjectedScore ?? null;
  if (lock.isFirstInningsLocked && lock.frozenScore !== undefined) {
    return lock.frozenScore;
  }
  if (isFirstInningsFinished(match)) {
    return lock.lastCompletedOverScore ?? lock.lastLiveScore ?? match.firstInnings.lockedProjectedScore ?? null;
  }
  return null;
}

export function getLockedWinnerCall(match: MatchData): ModelBResult | null {
  if (match.isDemo) return null;
  const lock = loadStore()[match.id];
  if (lock?.isMatchLocked && lock.frozenWinnerCall) {
    return lock.frozenWinnerCall;
  }
  return null;
}

export interface LockedMeta {
  over: number;
  score: string;
}

export function getLockedFirstInningsMeta(match: MatchData): LockedMeta | null {
  if (match.isDemo) {
    const lastCp = match.firstInningsHistory?.[match.firstInningsHistory.length - 1];
    if (lastCp && lastCp.over < 50) {
      return { over: lastCp.over, score: `${lastCp.runs}/${lastCp.wickets}` };
    }
    return null;
  }
  const lock = loadStore()[match.id];
  const over = lock?.frozenAtOver ?? lock?.lastCompletedOver ?? lock?.lastLiveOver;
  const runs = lock?.frozenAtRuns ?? lock?.lastCompletedOverRuns ?? lock?.lastLiveRuns;
  const wickets =
    lock?.frozenAtWickets ?? lock?.lastCompletedOverWickets ?? lock?.lastLiveWickets;
  if (over !== undefined && over < 50 && runs !== undefined && wickets !== undefined) {
    return { over, score: `${runs}/${wickets}` };
  }
  return null;
}

export function getLockedWinnerMeta(match: MatchData): LockedMeta | null {
  if (match.isDemo) {
    if (match.winnerStreakOver !== undefined && match.winnerStreakOver < 50 && match.winnerStreakScore) {
      return { over: match.winnerStreakOver, score: match.winnerStreakScore };
    }
    return getDemoWinnerStreakMeta(match);
  }
  const lock = loadStore()[match.id];
  if (
    lock?.winnerStreakOver !== undefined &&
    lock.winnerStreakOver < 50 &&
    lock.winnerStreakRuns !== undefined &&
    lock.winnerStreakWickets !== undefined
  ) {
    return {
      over: lock.winnerStreakOver,
      score: `${lock.winnerStreakRuns}/${lock.winnerStreakWickets}`,
    };
  }
  if (match.winnerStreakOver !== undefined && match.winnerStreakOver < 50 && match.winnerStreakScore) {
    return {
      over: match.winnerStreakOver,
      score: match.winnerStreakScore,
    };
  }
  if (
    lock?.isMatchLocked &&
    lock.frozenWinnerAtOver !== undefined &&
    Math.floor(lock.frozenWinnerAtOver) < 50 &&
    lock.frozenWinnerRuns !== undefined &&
    lock.frozenWinnerWickets !== undefined
  ) {
    return {
      over: Math.floor(lock.frozenWinnerAtOver),
      score: `${lock.frozenWinnerRuns}/${lock.frozenWinnerWickets}`,
    };
  }
  return null;
}

/**
 * Computes deterministic Model B unbroken streak start over for demo chase matches
 * so the preview accurately demonstrates "Updated on 5th over" (not changing every over).
 */
export function getDemoWinnerStreakMeta(match: MatchData): LockedMeta | null {
  if (!match.isDemo || !match.secondInnings) return null;
  const s = match.secondInnings;
  const wholeOv = Math.floor(s.overs);
  if (wholeOv < 5) return null;

  const target = match.target ?? match.firstInnings.runs + 1;
  const runsPerOv = s.runs / Math.max(1, s.overs);
  const wktsPerOv = s.wickets / Math.max(1, s.overs);

  let prevCall: string | null = null;
  let streakOver = 5;
  let streakScore = `${Math.round(runsPerOv * 5)}/${Math.round(wktsPerOv * 5)}`;

  for (let ov = 5; ov <= Math.min(49, wholeOv); ov++) {
    const r = Math.round(runsPerOv * ov);
    const w = Math.min(9, Math.round(wktsPerOv * ov));
    const mb = calculateModelB({
      overs: ov,
      runs: r,
      wickets: w,
      target,
      battingFirstTeam: match.firstInnings.teamName,
      chasingTeam: s.teamName,
    });
    if (mb.winnerText !== prevCall) {
      prevCall = mb.winnerText;
      streakOver = ov;
      streakScore = `${r}/${w}`;
    }
  }

  return { over: streakOver, score: streakScore };
}

/**
 * Returns the ordered 17 checkpoint rows (5,10,15,20,25,30,35,40,41..49) for Projected Score History.
 * Uses live recorded checkpoints + cricket_worm history for real matches; computes deterministic
 * Model A checkpoints for the demo innings break preview.
 */
export function getFirstInningsProjectionHistory(match: MatchData): ProjectedScoreCheckpoint[] {
  const fi = match.firstInnings;

  if (match.isDemo && match.firstInningsHistory && match.firstInningsHistory.length > 0) {
    return [...match.firstInningsHistory].sort((a, b) => a.over - b.over);
  }

  if (match.isDemo) {
    // Deterministic realistic scoring progression anchored to the demo match's known scoreAt10,
    // final runs/wickets, and last 3/5 overs, evaluated with exact calculateModelA.
    const runsAtOver: Record<number, number> = {
      5: 32,
      10: fi.scoreAt10 ?? 64,
      15: 92,
      20: 121,
      25: 152,
      30: 184,
      35: 214,
      40: 238,
      41: 245,
      42: 252,
      43: 258,
      44: 263,
      45: 269,
      46: 274,
      47: 280,
      48: 289,
      49: 301,
    };
    const wktsAtOver: Record<number, number> = {
      5: 0,
      10: 0,
      15: 1,
      20: 2,
      25: 2,
      30: 3,
      35: 4,
      40: 4,
      41: 4,
      42: 4,
      43: 5,
      44: 5,
      45: 5,
      46: 6,
      47: 7,
      48: 7,
      49: 8,
    };
    const scale = fi.runs / 312;
    const rows: ProjectedScoreCheckpoint[] = [];
    for (const ov of PROJECTION_CHECKPOINT_OVERS) {
      if (ov > Math.floor(fi.overs)) continue;
      const runs = Math.round((runsAtOver[ov] ?? fi.runs) * scale);
      const wickets = Math.min(fi.wickets, wktsAtOver[ov] ?? 0);
      const prev3Runs =
        ov >= 43
          ? Math.round((runsAtOver[ov - 3] ?? runs) * scale)
          : Math.round(runs * ((ov - 3) / Math.max(1, ov)));
      const modelA = calculateModelA({
        overs: ov,
        runs,
        wickets,
        scoreAt10: ov >= 10 ? fi.scoreAt10 ?? Math.round(64 * scale) : undefined,
        runsLast3Overs: Math.max(0, runs - prev3Runs),
        venue: match.venue,
        battingIndex: fi.battingIndex,
        bowlingIndex: fi.bowlingIndex,
      });
      if (modelA) {
        rows.push({ over: ov, runs, wickets, projected: modelA.projectedScore });
      }
    }
    return rows;
  }

  const lock = loadStore()[match.id];
  const merged: Record<number, ProjectedScoreCheckpoint> = {};
  if (match.firstInningsHistory) {
    for (const cp of match.firstInningsHistory) {
      merged[cp.over] = cp;
    }
  }
  if (lock?.firstInningsCheckpoints) {
    for (const [k, v] of Object.entries(lock.firstInningsCheckpoints)) {
      const ov = Number(k);
      if (CHECKPOINT_SET.has(ov) && v) {
        merged[ov] = v;
      }
    }
  }

  return PROJECTION_CHECKPOINT_OVERS.map((ov) => merged[ov]).filter(
    (cp): cp is ProjectedScoreCheckpoint => Boolean(cp),
  );
}
