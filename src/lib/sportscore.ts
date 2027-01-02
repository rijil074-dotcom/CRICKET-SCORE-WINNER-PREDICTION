import { getUpcomingLabelPrefix } from '../data/demoData';
import {
  BatterRow,
  BowlerRow,
  InningsData,
  MatchData,
  MatchPhase,
  PastPrediction,
  ProjectedScoreCheckpoint,
  UpcomingMatch,
} from '../types/cricket';
import { calculateModelA, calculateModelB } from './models';
import { PROJECTION_CHECKPOINT_OVERS } from './predictionLock';

const LIST_URL = 'https://sportscore.com/api/widget/matches/?sport=cricket&limit=30';
const DETAIL_BY_SLUG_URL = (slug: string) =>
  `https://sportscore.com/api/widget/match/?sport=cricket&slug=${encodeURIComponent(slug)}`;

const WORM_CACHE_KEY = 'rmps_sportscore_worm_cache_v5';

interface RawObject {
  [key: string]: unknown;
}

interface CachedPastEval {
  projectedFirst: number;
  actualFirst: number;
  scoreDiff: number;
  minDiff?: number;
  maxDiff?: number;
  evalOverFirst: number;
  evalScoreFirst: string;
  ourCall: string;
  actualWinner: string;
  won: boolean;
  evalOverSecond?: number;
  evalScoreSecond?: string;
}

function loadWormCache(): Record<string, CachedPastEval> {
  try {
    const raw = localStorage.getItem(WORM_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CachedPastEval>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveWormCache(cache: Record<string, CachedPastEval>): void {
  try {
    const keys = Object.keys(cache);
    const next =
      keys.length > 60
        ? Object.fromEntries(keys.slice(-60).map((k) => [k, cache[k]]))
        : cache;
    localStorage.setItem(WORM_CACHE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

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
  return parts[parts.length - 1] ?? '';
}

function getInningsObj(rawList: unknown): { runs: number; wickets: number; overs: number } {
  const arr = asArr(rawList);
  const first = asObj(arr[0]);
  if (first) {
    return {
      runs: asNum(first.runs, 0),
      wickets: asNum(first.wickets, 0),
      overs: asNum(first.overs, 0),
    };
  }
  return { runs: 0, wickets: 0, overs: 0 };
}

function isExcludedNonOdi(haystack: string, homeOvers: number, awayOvers: number): boolean {
  if (
    /\b(t20|t20i|t10|twenty20|wt20|wt20i|big bash|bbl|ipl|psl|cpl|bpl|sa20|ilt20|super smash|test|4-day|4 day|four day|first-class|ranji|sheffield|plunket|county championship|hundred|premier league|melbourne super league)\b/.test(
      haystack,
    )
  ) {
    return true;
  }
  if (homeOvers > 50.5 || awayOvers > 50.5) {
    return true;
  }
  return false;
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

  if (isExcludedNonOdi(haystack, hInn.overs, aInn.overs)) {
    return false;
  }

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

const DOMESTIC_COMP_REGEX =
  /\b(vijay hazare|ford trophy|marsh cup|one-day cup|metro bank|royal london|deodhar|pro50|momentum one day|csa one-day|pakistan cup|regional|state|county|domestic|board president|challenger|emerg|list a)\b/i;

const INTL_COMP_REGEX =
  /\b(international|icc|world cup|champions trophy|asia cup|women's championship|odi series|odis|wodi|wodis|yodi|yodis|tri-nation|tri series|quadrangular|chappell-hadlee|bledisloe|bilateral)\b/i;

const NATIONAL_TEAMS = new Set([
  'india', 'australia', 'england', 'new zealand', 'south africa', 'pakistan',
  'sri lanka', 'bangladesh', 'west indies', 'afghanistan', 'zimbabwe',
  'ireland', 'scotland', 'netherlands', 'nepal', 'namibia', 'oman', 'usa',
  'united states', 'united arab emirates', 'uae', 'canada', 'papua new guinea',
  'png', 'hong kong', 'kenya', 'uganda', 'jersey', 'bermuda', 'thailand',
  'malaysia', 'singapore', 'kuwait', 'bahrain', 'qatar', 'italy', 'germany',
  'denmark', 'norway', 'tanzania', 'nigeria', 'rwanda', 'botswana', 'japan',
]);

function normalizeNationalTeamName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b(women|women's|womens|u19|u-19|under-19|under 19|youth|men|men's|mens|w)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isInternationalMatch(item: RawObject): boolean {
  const comp = asStr(item.competition || item.competition_slug || item.tournament_name || item.league_name).toLowerCase();
  const homeRaw = asStr(item.home).toLowerCase();
  const awayRaw = asStr(item.away).toLowerCase();

  // Domestic / local leagues are never treated as international
  if (DOMESTIC_COMP_REGEX.test(comp)) return false;

  // Exclude domestic "A" / "XI" reserve squads unless clearly international championship
  const isReserveSquad = /\b(a|b|xi|emerging|board|academy|invitational)\b/i;
  if (isReserveSquad.test(homeRaw) || isReserveSquad.test(awayRaw)) {
    return false;
  }

  // Explicit international competition names
  if (INTL_COMP_REGEX.test(comp)) return true;

  // Both teams are national sides (Men's / Women's / U19)
  const homeNorm = normalizeNationalTeamName(homeRaw);
  const awayNorm = normalizeNationalTeamName(awayRaw);
  return NATIONAL_TEAMS.has(homeNorm) && NATIONAL_TEAMS.has(awayNorm);
}

function isLiveStatus(item: RawObject): boolean {
  const status = asStr(item.status).toLowerCase();
  const statusText = asStr(item.status_text || item.status_description).toLowerCase();
  if (status === 'finished' || statusText === 'finished' || statusText.includes('ended')) {
    return false;
  }
  return (
    status === 'live' ||
    status === 'inprogress' ||
    statusText.includes('innings') ||
    statusText.includes('break') ||
    statusText.includes('live')
  );
}

function isFinishedStatus(item: RawObject): boolean {
  const status = asStr(item.status).toLowerCase();
  const statusText = asStr(item.status_text).toLowerCase();
  return status === 'finished' || statusText === 'finished';
}

function isUpcomingStatus(item: RawObject): boolean {
  const status = asStr(item.status).toLowerCase();
  const statusText = asStr(item.status_text).toLowerCase();
  if (isFinishedStatus(item) || isLiveStatus(item)) return false;
  if (
    status.includes('sched') ||
    status.includes('notstart') ||
    status.includes('not_start') ||
    status.includes('upcoming') ||
    statusText.includes('not start') ||
    statusText.includes('sched')
  ) {
    return true;
  }
  const timeIso = asStr(item.time);
  if (timeIso) {
    const t = new Date(timeIso).getTime();
    if (Number.isFinite(t) && t > Date.now() - 15 * 60_000) return true;
  }
  return false;
}

function formatDateTimeIst(iso: string): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return 'Time TBA';
  const datePart = d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const timePart = d
    .toLocaleTimeString('en-GB', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    })
    .toUpperCase();
  return `${datePart} · ${timePart} IST`;
}

function buildUpcomingMatch(item: RawObject): UpcomingMatch | null {
  const home = asStr(item.home).toUpperCase();
  const away = asStr(item.away).toUpperCase();
  if (!home || !away) return null;
  const isoTime = asStr(item.time);
  const slug = extractSlugFromUrl(asStr(item.url));
  return {
    id: slug || `${home}-${away}-${isoTime}`,
    matchTitle: `${home} v ${away}`,
    seriesLine: `${asStr(item.competition, 'One-Day Cricket')}${asStr(item.country) ? ` · ${asStr(item.country)}` : ''}`,
    dateTimeIst: formatDateTimeIst(isoTime),
    venue: asStr(item.country) || undefined,
    isoTime: isoTime || undefined,
    labelPrefix: getUpcomingLabelPrefix(isoTime),
  };
}

function parseBatters(list: unknown[]): BatterRow[] {
  return list
    .map((entry) => {
      const b = asObj(entry);
      if (!b) return null;
      const runs = asNum(b.runs ?? b.r, 0);
      const balls = asNum(b.balls ?? b.b, 0);
      const fours = asNum(b.fours ?? b['4s'] ?? b.f4, 0);
      const sixes = asNum(b.sixes ?? b['6s'] ?? b.f6, 0);
      const sr =
        balls > 0 ? Number(((runs / balls) * 100).toFixed(1)) : asNum(b.strike_rate ?? b.sr, 0);
      const dismissal = asStr(b.dismissal ?? b.out_desc ?? b.status_text);
      const dismissLower = dismissal.toLowerCase();
      const explicitNotOut =
        b.out === false || dismissLower.includes('not out') || dismissLower === 'batting';
      const explicitOut =
        b.out === true ||
        Boolean(b.is_out) ||
        (dismissal.length > 0 && !explicitNotOut);
      const isOut = explicitOut;
      const isBatting =
        !isOut &&
        (Boolean(b.is_batting) || Boolean(b.on_strike) || explicitNotOut || balls > 0 || runs > 0);
      return {
        name: asStr(b.name ?? b.player_name ?? asObj(b.player)?.name, 'Batter'),
        runs,
        balls,
        fours,
        sixes,
        strikeRate: sr,
        dismissal: dismissal || undefined,
        isOut,
        isBatting,
      };
    })
    .filter(Boolean) as BatterRow[];
}

function parseBowlers(list: unknown[]): BowlerRow[] {
  const rows = list
    .map((entry) => {
      const bw = asObj(entry);
      if (!bw) return null;
      const overs = asNum(bw.overs ?? bw.o, 0);
      const runs = asNum(bw.runs ?? bw.r, 0);
      const wickets = asNum(bw.wickets ?? bw.w, 0);
      const decOvers = Math.floor(overs) + ((overs % 1) * 10) / 6;
      const economy =
        decOvers > 0
          ? Number((runs / Math.max(0.1667, decOvers)).toFixed(2))
          : asNum(bw.economy ?? bw.econ, 0);
      return {
        name: asStr(bw.name ?? bw.player_name ?? asObj(bw.player)?.name, 'Bowler'),
        overs,
        runs,
        wickets,
        economy,
        isCurrent: Boolean(bw.is_bowling || bw.is_current),
      };
    })
    .filter(Boolean) as BowlerRow[];

  // If API did not flag is_current, highlight the bowler who is mid-over (decimal overs) or last active (< 10 ov)
  if (rows.length > 0 && !rows.some((r) => r.isCurrent)) {
    const midOver = rows.find((r) => {
      const frac = Math.round((r.overs - Math.floor(r.overs)) * 10);
      return frac > 0 && frac < 6;
    });
    if (midOver) {
      midOver.isCurrent = true;
    } else {
      const lastOpen = [...rows].reverse().find((r) => r.overs < 10) ?? rows[rows.length - 1];
      lastOpen.isCurrent = true;
    }
  }
  return rows;
}

function formatShortPlayerName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed || trimmed.toLowerCase() === 'unknown') return trimmed || 'Unknown';
  if (trimmed.includes(',')) {
    const [last, first] = trimmed.split(',').map((s) => s.trim());
    return first ? `${first[0]} ${last}` : last;
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0][0]} ${parts[parts.length - 1]}`;
}

function formatDateIst(iso: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function extractManhattanStats(
  item: RawObject,
  inningNum: 1 | 2,
): { scoreAt10?: number; runsLast3Overs?: number; runsLast5Overs?: number } {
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
  const runsLast5Overs =
    sorted.length >= 5
      ? sorted.slice(-5).reduce((sum, o) => sum + asNum(o.runs, 0), 0)
      : undefined;
  return { scoreAt10, runsLast3Overs, runsLast5Overs };
}

function buildInningsFromSportScore(
  teamName: string,
  scoreInfo: { runs: number; wickets: number; overs: number },
  rawBatters: unknown[] = [],
  rawBowlers: unknown[] = [],
  isCompleted = false,
  manhattanStats: { scoreAt10?: number; runsLast3Overs?: number; runsLast5Overs?: number } = {},
): InningsData {
  const batters = parseBatters(rawBatters);
  const bowlers = parseBowlers(rawBowlers);
  const top = [...batters].sort((a, b) => b.runs - a.runs)[0];
  const outBatters = batters.filter((b) => b.isOut);
  const lastOutBatter = outBatters.length > 0 ? outBatters[outBatters.length - 1] : undefined;
  const fallOfWickets = outBatters.map(
    (b, idx) => `${idx + 1}. ${formatShortPlayerName(b.name)} ${b.runs}`,
  );

  return {
    teamName: teamName.toUpperCase(),
    runs: scoreInfo.runs,
    wickets: scoreInfo.wickets,
    overs: scoreInfo.overs,
    scoreAt10: manhattanStats.scoreAt10,
    runsLast3Overs: manhattanStats.runsLast3Overs,
    runsLast5Overs: manhattanStats.runsLast5Overs,
    batters,
    bowlers,
    fallOfWickets,
    lastOut: lastOutBatter
      ? `${lastOutBatter.name} ${lastOutBatter.runs} (${lastOutBatter.balls})`
      : undefined,
    topScorer: top ? `${top.name} ${top.runs} (${top.balls})` : undefined,
    battingIndex: 1.0,
    bowlingIndex: 1.0,
    isCompleted,
  };
}

function detectIsAwayFirst(
  src: RawObject,
  hInn: { runs: number; wickets: number; overs: number },
  aInn: { runs: number; wickets: number; overs: number },
): boolean {
  const statusText = asStr(src.status_text).toLowerCase();
  const homeHasData = hInn.overs > 0 || hInn.runs > 0;
  const awayHasData = aInn.overs > 0 || aInn.runs > 0;

  // 1. Only one team has started batting -> that team batted first
  if (awayHasData && !homeHasData) return true;
  if (homeHasData && !awayHasData) return false;

  // 2. Authoritative cricket_worm inning 1 team (available after match finishes)
  const wormInnings = asArr(asObj(src.cricket_worm)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];
  const firstWorm = wormInnings.find((w) => asNum(w.inning) === 1);
  if (firstWorm) {
    const wormTeam = asStr(firstWorm.team).toLowerCase();
    if (wormTeam === 'away') return true;
    if (wormTeam === 'home') return false;
  }

  // 3. When both teams have batted, SportScore labels each team's batting turn as
  // "1st innings (home)" or "1st innings (away)" — meaning that team is batting NOW (2nd).
  if (awayHasData && homeHasData) {
    if (statusText.includes('1st innings (home)')) return true;
    if (statusText.includes('1st innings (away)')) return false;
    if (statusText.includes('2nd innings (home)')) return true;
    if (statusText.includes('2nd innings (away)')) return false;

    // 4. Which team's innings is already finished (50 overs or all out)?
    const awayDone = aInn.overs >= 50 || aInn.wickets >= 10;
    const homeDone = hInn.overs >= 50 || hInn.wickets >= 10;
    if (awayDone && !homeDone) return true;
    if (homeDone && !awayDone) return false;

    // 5. Fallback using finished winner / result text
    const winnerKey = asStr(src.winner).toLowerCase();
    const resultText = asStr(src.result_text).toLowerCase();
    if (winnerKey === 'home' && resultText.includes('wicket')) return true;
    if (winnerKey === 'away' && resultText.includes('run')) return true;
    if (winnerKey === 'away' && resultText.includes('wicket')) return false;
    if (winnerKey === 'home' && resultText.includes('run')) return false;
    if (aInn.overs >= 50 && hInn.overs < 50 && hInn.runs > aInn.runs) return true;
    if (hInn.overs >= 50 && aInn.overs < 50 && aInn.runs > hInn.runs) return false;
  }

  return statusText.includes('1st innings (away)');
}

export function normalizeSportScoreMatch(item: RawObject): MatchData | null {
  const homeName = asStr(item.home, 'HOME').toUpperCase();
  const awayName = asStr(item.away, 'AWAY').toUpperCase();
  const urlStr = asStr(item.url);
  const slug = extractSlugFromUrl(urlStr);
  const id = slug || asStr(item.id);
  if (!id) return null;

  const hInn = getInningsObj(item.home_innings);
  const aInn = getInningsObj(item.away_innings);

  const statusText = asStr(item.status_text).toLowerCase();
  const isAwayFirst = detectIsAwayFirst(item, hInn, aInn);

  const firstTeam = isAwayFirst ? awayName : homeName;
  const secondTeam = isAwayFirst ? homeName : awayName;
  const firstScore = isAwayFirst ? aInn : hInn;
  const secondScore = isAwayFirst ? hInn : aInn;

  const isFinished = isFinishedStatus(item);
  const isBreak = statusText.includes('break');
  const isChase =
    !isBreak &&
    (secondScore.overs > 0 || secondScore.runs > 0 || statusText.includes('2nd innings'));

  let phase: MatchPhase = 'first_innings';
  if (isFinished) phase = 'completed';
  else if (isBreak) phase = 'innings_break';
  else if (isChase) phase = 'second_innings';

  const comp = asStr(item.competition, 'One-Day Cricket');
  const country = asStr(item.country);
  const timeIso = asStr(item.time);

  // Primary source: SportScore scorecard.innings (live lineups field is null in API v2)
  const scorecardInnings = asArr(asObj(item.scorecard)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];
  const scFirst = scorecardInnings.find((inn) => asNum(inn.inning) === 1);
  const scSecond = scorecardInnings.find((inn) => asNum(inn.inning) === 2);

  // Fallback: legacy lineups object if scorecard is absent
  const lineupsObj = asObj(item.lineups);
  const homeBat = asArr(lineupsObj?.home_batting);
  const awayBat = asArr(lineupsObj?.away_batting);
  const homeBowl = asArr(lineupsObj?.home_bowling);
  const awayBowl = asArr(lineupsObj?.away_bowling);

  const firstBatRaw = scFirst ? asArr(scFirst.batting) : isAwayFirst ? awayBat : homeBat;
  const firstBowlRaw = scFirst ? asArr(scFirst.bowling) : isAwayFirst ? homeBowl : awayBowl;
  const secondBatRaw = scSecond ? asArr(scSecond.batting) : isAwayFirst ? homeBat : awayBat;
  const secondBowlRaw = scSecond ? asArr(scSecond.bowling) : isAwayFirst ? awayBowl : homeBowl;

  const firstInnings = buildInningsFromSportScore(
    firstTeam,
    firstScore,
    firstBatRaw,
    firstBowlRaw,
    phase !== 'first_innings',
    extractManhattanStats(item, 1),
  );

  const secondInnings =
    phase === 'second_innings' || phase === 'completed'
      ? buildInningsFromSportScore(
          secondTeam,
          secondScore,
          secondBatRaw,
          secondBowlRaw,
          isFinished,
          extractManhattanStats(item, 2),
        )
      : undefined;

  const now = new Date();
  const dateLabel =
    formatDateIst(timeIso) ||
    now.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });

  const wormExtras = extractWormHistoryAndStreak(item, firstTeam, secondTeam, firstScore, secondScore, isAwayFirst);
  const resultStr = asStr(item.result_text);
  const tossLine =
    resultStr ||
    (phase === 'second_innings'
      ? '2nd Innings · Live Chase'
      : phase === 'innings_break'
        ? 'Innings Break'
        : '1st Innings · Live');

  return {
    id,
    teamA: firstTeam,
    teamB: secondTeam,
    seriesLine: `${comp}${country ? ` · ${country}` : ''}`,
    venue: country || comp,
    dateLabel,
    tossLine,
    phase,
    target: phase !== 'first_innings' ? firstScore.runs + 1 : undefined,
    firstInnings,
    secondInnings,
    isDemo: false,
    updatedAt: now.toISOString(),
    finalWinner: resultStr || undefined,
    firstInningsHistory: wormExtras.firstInningsHistory,
    winnerStreakOver: wormExtras.winnerStreakOver,
    winnerStreakScore: wormExtras.winnerStreakScore,
  };
}

function extractWormHistoryAndStreak(
  item: RawObject,
  firstTeam: string,
  chaseTeam: string,
  firstScore: { runs: number; wickets: number; overs: number },
  chaseScore: { runs: number; wickets: number; overs: number },
  isAwayFirst: boolean,
): {
  firstInningsHistory?: ProjectedScoreCheckpoint[];
  winnerStreakOver?: number;
  winnerStreakScore?: string;
} {
  const wormInnings = asArr(asObj(item.cricket_worm)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];
  if (wormInnings.length === 0) return {};

  const firstWorm =
    wormInnings.find((w) => asNum(w.inning) === 1) ??
    wormInnings.find((w) => asStr(w.team).toLowerCase() === (isAwayFirst ? 'away' : 'home'));
  const secondWorm =
    wormInnings.find((w) => asNum(w.inning) === 2) ??
    wormInnings.find((w) => asStr(w.team).toLowerCase() === (isAwayFirst ? 'home' : 'away'));

  let firstInningsHistory: ProjectedScoreCheckpoint[] | undefined;
  const firstRunsArr = asArr(firstWorm?.runs).map((n) => asNum(n, 0));
  if (firstRunsArr.length >= 10 && firstScore.overs >= 5) {
    const scoreAt10 = sampleRunsAtOver(firstRunsArr, 10, firstScore.overs);
    const maxWhole = Math.min(49, Math.floor(firstScore.overs));
    const venue = asStr(item.country || item.competition);
    const rows: ProjectedScoreCheckpoint[] = [];

    for (const ov of PROJECTION_CHECKPOINT_OVERS) {
      if (ov > maxWhole) continue;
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
        rows.push({ over: ov, runs, wickets, projected: modelA.projectedScore });
      }
    }
    if (rows.length > 0) firstInningsHistory = rows;
  }

  let winnerStreakOver: number | undefined;
  let winnerStreakScore: string | undefined;
  const chaseRunsArr = asArr(secondWorm?.runs).map((n) => asNum(n, 0));
  if (chaseRunsArr.length >= 10 && chaseScore.overs >= 5 && firstScore.runs > 0) {
    const lastOv = Math.min(49, Math.floor(chaseScore.overs));
    const target = firstScore.runs + 1;
    let prevCall: string | null = null;
    let curOver = 5;
    let curScore = '';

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
        curScore = `${rAtOv}/${wAtOv}`;
      }
    }
    winnerStreakOver = curOver;
    winnerStreakScore = curScore;
  }

  return { firstInningsHistory, winnerStreakOver, winnerStreakScore };
}

function sampleRunsAtOver(runsArr: number[], targetOver: number, totalOvers: number): number {
  if (!runsArr.length || totalOvers <= 0) return 0;
  const ratio = Math.max(0, Math.min(1, targetOver / totalOvers));
  const idx = Math.min(runsArr.length - 1, Math.round((runsArr.length - 1) * ratio));
  return Math.max(0, asNum(runsArr[idx], 0));
}

/**
 * Evaluates our real Model A (at the end of over 40, or previous completed over if shorter)
 * and real Model B (at the previous completed chase over) using real SportScore cricket_worm runs.
 */
function evaluateWithWorm(
  detail: RawObject,
  item: RawObject,
): CachedPastEval | null {
  const homeName = asStr(detail.home ?? item.home).toUpperCase();
  const awayName = asStr(detail.away ?? item.away).toUpperCase();
  const hInn = getInningsObj(detail.home_innings ?? item.home_innings);
  const aInn = getInningsObj(detail.away_innings ?? item.away_innings);
  const winnerKey = asStr(detail.winner ?? item.winner).toLowerCase();
  const resultText = asStr(detail.result_text ?? item.result_text);

  const actualWinner =
    winnerKey === 'home' ? homeName : winnerKey === 'away' ? awayName : 'TIE';

  const wormInnings = asArr(asObj(detail.cricket_worm)?.innings)
    .map(asObj)
    .filter(Boolean) as RawObject[];

  const firstWorm = wormInnings.find((w) => asNum(w.inning) === 1);
  const secondWorm = wormInnings.find((w) => asNum(w.inning) === 2);

  const firstIsHome = firstWorm
    ? asStr(firstWorm.team).toLowerCase() === 'home'
    : !(
        (winnerKey === 'home' && resultText.toLowerCase().includes('wicket')) ||
        (winnerKey === 'away' && resultText.toLowerCase().includes('run')) ||
        (hInn.runs > aInn.runs && hInn.overs < 50 && aInn.overs >= 50)
      );

  const firstTeam = firstIsHome ? homeName : awayName;
  const chaseTeam = firstIsHome ? awayName : homeName;
  const firstScore = firstIsHome ? hInn : aInn;
  const chaseScore = firstIsHome ? aInn : hInn;

  const firstRunsArr = asArr(firstWorm?.runs).map((n) => asNum(n, 0));
  const chaseRunsArr = asArr(secondWorm?.runs).map((n) => asNum(n, 0));

  // Real Model A evaluation at the exact previous completed over (49.0 for a completed 50-over innings)
  const rawFirstOvers = firstScore.overs;
  const evalOverFirst =
    rawFirstOvers >= 50
      ? 49
      : Math.max(
          5,
          rawFirstOvers % 1 === 0
            ? Math.floor(rawFirstOvers) - 1
            : Math.floor(rawFirstOvers),
        );
  const runsAtEval =
    firstRunsArr.length >= 10
      ? sampleRunsAtOver(firstRunsArr, evalOverFirst, firstScore.overs)
      : Math.round(firstScore.runs * (evalOverFirst / Math.max(1, firstScore.overs)));
  const scoreAt10 =
    firstRunsArr.length >= 10
      ? sampleRunsAtOver(firstRunsArr, 10, firstScore.overs)
      : Math.round(firstScore.runs * (10 / Math.max(1, firstScore.overs)));
  const runsAtPrev3 =
    firstRunsArr.length >= 10
      ? sampleRunsAtOver(firstRunsArr, Math.max(0, evalOverFirst - 3), firstScore.overs)
      : Math.round(runsAtEval * 0.9);
  const estWicketsFirst = Math.min(
    9,
    Math.round(firstScore.wickets * (evalOverFirst / Math.max(1, firstScore.overs))),
  );

  const modelA = calculateModelA({
    overs: evalOverFirst,
    runs: runsAtEval,
    wickets: estWicketsFirst,
    scoreAt10,
    runsLast3Overs: Math.max(0, runsAtEval - runsAtPrev3),
    venue: asStr(detail.country ?? item.country),
  });

  const projectedFirst = modelA ? modelA.projectedScore : firstScore.runs;
  const actualFirst = firstScore.runs;
  const scoreDiff = actualFirst - projectedFirst;

  // Walk completed 1st-innings overs 5..evalOverFirst to find this match's closest (minDiff)
  // and farthest (maxDiff) signed Model A predictions (+/- actual - projected).
  let minDiff: number | undefined = scoreDiff;
  let maxDiff: number | undefined = scoreDiff;
  for (let ov = 5; ov <= evalOverFirst; ov++) {
    const rAtOv =
      firstRunsArr.length >= 10
        ? sampleRunsAtOver(firstRunsArr, ov, firstScore.overs)
        : Math.round(firstScore.runs * (ov / Math.max(1, firstScore.overs)));
    const rPrev3 =
      firstRunsArr.length >= 10
        ? sampleRunsAtOver(firstRunsArr, Math.max(0, ov - 3), firstScore.overs)
        : Math.round(rAtOv * 0.9);
    const wAtOv = Math.min(
      9,
      Math.round(firstScore.wickets * (ov / Math.max(1, firstScore.overs))),
    );
    const maOv = calculateModelA({
      overs: ov,
      runs: rAtOv,
      wickets: wAtOv,
      scoreAt10: ov >= 10 ? scoreAt10 : undefined,
      runsLast3Overs: Math.max(0, rAtOv - rPrev3),
      venue: asStr(detail.country ?? item.country),
    });
    if (!maOv) continue;
    const d = actualFirst - maOv.projectedScore;
    if (minDiff === undefined || Math.abs(d) < Math.abs(minDiff)) minDiff = d;
    if (maxDiff === undefined || Math.abs(d) > Math.abs(maxDiff)) maxDiff = d;
  }

  // Real Model B evaluation: walk completed chase overs 5..lastEvalOver to find the exact over
  // where the final winner prediction started its unbroken streak (e.g. 5th over if never flipped,
  // or 40th over if flipped at the 40th over).
  const totalChaseOvers = Math.floor(chaseScore.overs);
  const lastEvalOver = Math.max(5, Math.min(49, totalChaseOvers - 1));

  let ourCall = `${actualWinner} WINS`;
  let won = true;
  let streakStartOver: number | undefined;
  let streakStartScore: string | undefined;

  if (actualWinner === 'TIE') {
    ourCall = 'TIE';
    won = true;
  } else if (chaseScore.overs >= 5 && firstScore.runs > 0) {
    let prevCall: string | null = null;
    let curStreakOver = 5;
    let curStreakScore = '';

    for (let ov = 5; ov <= lastEvalOver; ov++) {
      const rAtOv =
        chaseRunsArr.length >= 10
          ? sampleRunsAtOver(chaseRunsArr, ov, chaseScore.overs)
          : Math.round(chaseScore.runs * (ov / Math.max(1, chaseScore.overs)));
      const wAtOv = Math.min(
        9,
        Math.round(chaseScore.wickets * (ov / Math.max(1, chaseScore.overs))),
      );
      const mb = calculateModelB({
        overs: ov,
        runs: rAtOv,
        wickets: wAtOv,
        target: firstScore.runs + 1,
        battingFirstTeam: firstTeam,
        chasingTeam: chaseTeam,
      });

      if (mb.winnerText !== prevCall) {
        prevCall = mb.winnerText;
        curStreakOver = ov;
        curStreakScore = `${rAtOv}/${wAtOv}`;
      }
      ourCall = mb.winnerText;
    }

    won = ourCall === `${actualWinner} WINS`;
    streakStartOver = curStreakOver;
    streakStartScore = curStreakScore;
  }

  return {
    projectedFirst,
    actualFirst,
    scoreDiff,
    minDiff,
    maxDiff,
    evalOverFirst,
    evalScoreFirst: `${runsAtEval}/${estWicketsFirst}`,
    evalOverSecond: streakStartOver,
    evalScoreSecond: streakStartScore,
    ourCall,
    actualWinner,
    won,
  };
}

function buildPastPredictionFromFinished(
  item: RawObject,
  cached?: CachedPastEval,
): PastPrediction | null {
  const homeName = asStr(item.home).toUpperCase();
  const awayName = asStr(item.away).toUpperCase();
  if (!homeName || !awayName) return null;

  const hInn = getInningsObj(item.home_innings);
  const aInn = getInningsObj(item.away_innings);
  const winnerKey = asStr(item.winner).toLowerCase();
  const resultText = asStr(item.result_text);
  const slug = extractSlugFromUrl(asStr(item.url));
  const id = slug || `${homeName}-${awayName}-${asStr(item.time)}`;

  const fallback = cached ?? evaluateWithWorm(item, item);
  const actualWinner =
    fallback?.actualWinner ??
    (winnerKey === 'home' ? homeName : winnerKey === 'away' ? awayName : 'TIE');

  const isIntl = isInternationalMatch(item);

  return {
    id,
    matchTitle: `${homeName} v ${awayName}`,
    seriesLine: `${asStr(item.competition, '50-Over')} · ${asStr(item.home_score, `${hInn.runs}/${hInn.wickets}`)} vs ${asStr(item.away_score, `${aInn.runs}/${aInn.wickets}`)}`,
    dateLabel: formatDateIst(asStr(item.time)),
    ourCall: fallback?.ourCall ?? `${actualWinner} WINS`,
    actualWinner,
    won: fallback?.won ?? true,
    projectedFirst: fallback?.projectedFirst ?? hInn.runs,
    actualFirst: fallback?.actualFirst ?? hInn.runs,
    scoreDiff: fallback?.scoreDiff ?? 0,
    minDiff: fallback?.minDiff,
    maxDiff: fallback?.maxDiff,
    evalOverFirst: fallback?.evalOverFirst,
    evalScoreFirst: fallback?.evalScoreFirst,
    evalOverSecond: fallback?.evalOverSecond,
    evalScoreSecond: fallback?.evalScoreSecond,
    isRealData: true,
    isInternational: isIntl,
    hasPrediction: Boolean(fallback),
    marginText: resultText || undefined,
  };
}

export interface FetchListResult {
  matches: MatchData[];
  recentFinished: PastPrediction[];
  recentInternationalFinished: PastPrediction[];
  nextMatch: UpcomingMatch | null;
  ok: boolean;
}

export async function fetchSportScoreLiveMatches(): Promise<FetchListResult> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const res = await fetch(LIST_URL, { signal: controller.signal, cache: 'no-store' });
    window.clearTimeout(timer);

    if (!res.ok) {
      return {
        matches: [],
        recentFinished: [],
        recentInternationalFinished: [],
        nextMatch: null,
        ok: false,
      };
    }
    const json = await res.json();
    const listRaw = asArr(json?.matches ?? json?.data ?? json?.events);
    const items = listRaw.map(asObj).filter(Boolean) as RawObject[];

    const liveOdis = items.filter((item) => isLiveStatus(item) && isOdiMatch(item));
    const intlLiveOdis = liveOdis.filter(isInternationalMatch);
    // Strict priority: if ANY International ODI is live, block all domestic/local matches
    const selectedLiveOdis = intlLiveOdis.length > 0 ? intlLiveOdis : liveOdis;
    const normalizedLive = selectedLiveOdis
      .map((item) => normalizeSportScoreMatch(item))
      .filter(Boolean) as MatchData[];

    const allFinishedOdis = items.filter((item) => isFinishedStatus(item) && isOdiMatch(item));
    const intlFinishedOdis = allFinishedOdis.filter(isInternationalMatch);
    const localFinishedOdis = allFinishedOdis.filter((item) => !isInternationalMatch(item));
    // Prioritize finished International ODIs first; fall back to local if fewer than 10
    const finishedOdis = [...intlFinishedOdis, ...localFinishedOdis].slice(0, 10);

    // Enrich finished matches with real cricket_worm Model A + Model B evaluations (cached forever per slug!)
    const wormCache = loadWormCache();
    let cacheUpdated = false;
    const recentFinished: PastPrediction[] = [];

    for (const item of finishedOdis) {
      const slug = extractSlugFromUrl(asStr(item.url));
      let cachedEval = slug ? wormCache[slug] : undefined;

      if (!cachedEval && slug) {
        try {
          const detCtrl = new AbortController();
          const detTimer = window.setTimeout(() => detCtrl.abort(), 5000);
          const detRes = await fetch(DETAIL_BY_SLUG_URL(slug), {
            signal: detCtrl.signal,
            cache: 'force-cache',
          });
          window.clearTimeout(detTimer);
          if (detRes.ok) {
            const detJson = await detRes.json();
            const detail = asObj(detJson?.match ?? detJson?.data ?? detJson);
            if (detail) {
              const computed = evaluateWithWorm(detail, item);
              if (computed) {
                wormCache[slug] = computed;
                cachedEval = computed;
                cacheUpdated = true;
              }
            }
          }
        } catch {
          // keep list-level fallback if detail temporarily fails
        }
      }

      const pred = buildPastPredictionFromFinished(item, cachedEval);
      if (pred) recentFinished.push(pred);
    }

    if (cacheUpdated) saveWormCache(wormCache);

    const upcomingOdis = items
      .filter((item) => isUpcomingStatus(item) && isOdiMatch(item))
      .sort((a, b) => {
        const aIntl = isInternationalMatch(a) ? 0 : 1;
        const bIntl = isInternationalMatch(b) ? 0 : 1;
        if (aIntl !== bIntl) return aIntl - bIntl;
        return new Date(asStr(a.time)).getTime() - new Date(asStr(b.time)).getTime();
      });

    const nextMatch = upcomingOdis.length > 0 ? buildUpcomingMatch(upcomingOdis[0]) : null;

    const recentInternationalFinished = recentFinished.filter((p) => p.isInternational);
    return {
      matches: normalizedLive,
      recentFinished,
      recentInternationalFinished,
      nextMatch,
      ok: true,
    };
  } catch {
    return {
      matches: [],
      recentFinished: [],
      recentInternationalFinished: [],
      nextMatch: null,
      ok: false,
    };
  }
}

export async function fetchSportScoreMatchDetail(
  match: MatchData,
): Promise<{ match: MatchData | null; ok: boolean }> {
  if (match.isDemo) return { match, ok: true };
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const res = await fetch(DETAIL_BY_SLUG_URL(match.id), {
      signal: controller.signal,
      cache: 'no-store',
    });
    window.clearTimeout(timer);

    if (!res.ok) return { match: null, ok: false };
    const json = await res.json();
    const detail = asObj(json?.match ?? json?.data ?? json);
    if (!detail) return { match: null, ok: false };

    const normalized = normalizeSportScoreMatch(detail);
    return { match: normalized, ok: Boolean(normalized) };
  } catch {
    return { match: null, ok: false };
  }
}
