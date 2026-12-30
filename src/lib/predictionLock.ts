import { MatchData } from '../types/cricket';
import { calculateModelA, calculateModelB, ModelBResult } from './models';

const LOCK_STORAGE_KEY = 'rmps_locked_predictions_v1';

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

  // Second innings winner prediction frozen once match finishes
  frozenWinnerCall?: ModelBResult;
  frozenWinnerAtOver?: number;
  frozenWinnerRuns?: number;
  frozenWinnerWickets?: number;
  lastWinnerText?: string;
  winnerStreakOver?: number;
  winnerStreakRuns?: number;
  winnerStreakWickets?: number;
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
 * Records live Model A projected score at the end of every completed over and permanently
 * freezes it once the first innings ends (never overwriting afterward).
 * Also freezes Model B winner call once the match ends.
 */
export function recordMatchPredictions(match: MatchData): MatchProjectionLock {
  // Never persist demo matches over real locked history unnecessarily, but still compute safely
  const store = loadStore();
  const existing: MatchProjectionLock = store[match.id] ?? {
    isFirstInningsLocked: false,
    isMatchLocked: false,
  };

  let changed = false;
  const firstDone = isFirstInningsFinished(match);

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

        // Snapshot permanently when a full over finishes (e.g. 48.0, 49.0) or over advances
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
        } else if (existing.lastCompletedOver === undefined) {
          // First observation mid-over: save baseline so we always have a pre-end value
          existing.lastCompletedOverScore = modelA.projectedScore;
          existing.lastCompletedOver = currentOverWhole;
          existing.lastCompletedOverRuns = match.firstInnings.runs;
          existing.lastCompletedOverWickets = match.firstInnings.wickets;
          changed = true;
        }
      }
    } else if (firstDone) {
      // First innings just ended — lock permanently at the previous completed over's projected score!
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

      const wholeOv = Math.floor(match.secondInnings.overs);
      const ballsPart = Math.round((match.secondInnings.overs - wholeOv) * 10);
      const ordinalOver = ballsPart === 0 ? wholeOv : wholeOv + 1;

      // Only reset the "Predicted on Xth over" stamp when the call actually flips!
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
  if (match.isDemo) return null;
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
  if (match.isDemo) return null;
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
