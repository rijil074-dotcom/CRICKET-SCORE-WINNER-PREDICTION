import { MatchData, PastPrediction } from '../types/cricket';

const PAST_STORAGE_KEY = 'rmps_cricket_past_predictions_v1';
const INTL_HISTORY_STORAGE_KEY = 'rmps_intl_history_v4';

export const DEMO_SECOND_INNINGS_MATCH: MatchData = {
  id: 'demo-ind-aus-chase',
  teamA: 'INDIA',
  teamB: 'AUSTRALIA',
  seriesLine: "ICC ODI World Cup · Match 12 · ODI · Men's",
  venue: 'Wankhede Stadium, Mumbai',
  dateLabel: 'Sunday 27 Dec 2026',
  tossLine: 'Toss: India won the toss and chose to bat',
  phase: 'second_innings',
  target: 313,
  isDemo: true,
  firstInnings: {
    teamName: 'INDIA',
    teamShort: 'IND',
    runs: 312,
    wickets: 8,
    overs: 50.0,
    scoreAt10: 64,
    runsLast3Overs: 34,
    runsLast5Overs: 52,
    isCompleted: true,
    batters: [
      { name: 'R Sharma', runs: 54, balls: 42, fours: 7, sixes: 2, strikeRate: 128.6, dismissal: 'c Inglis b Starc', isOut: true },
      { name: 'S Gill', runs: 38, balls: 44, fours: 4, sixes: 0, strikeRate: 86.4, dismissal: 'b Cummins', isOut: true },
      { name: 'V Kohli', runs: 84, balls: 71, fours: 8, sixes: 1, strikeRate: 118.3, dismissal: 'c Marsh b Hazlewood', isOut: true },
      { name: 'S Iyer', runs: 41, balls: 38, fours: 3, sixes: 1, strikeRate: 107.9, dismissal: 'c Smith b Zampa', isOut: true },
      { name: 'KL Rahul', runs: 49, balls: 43, fours: 4, sixes: 1, strikeRate: 114.0, dismissal: 'not out', isOut: false },
      { name: 'H Pandya', runs: 22, balls: 17, fours: 2, sixes: 1, strikeRate: 129.4, dismissal: 'b Starc', isOut: true },
      { name: 'R Jadeja', runs: 11, balls: 14, fours: 1, sixes: 0, strikeRate: 78.6, dismissal: 'c Maxwell b Cummins', isOut: true },
      { name: 'M Shami', runs: 5, balls: 8, fours: 1, sixes: 0, strikeRate: 62.5, dismissal: 'run out', isOut: true },
      { name: 'K Yadav', runs: 3, balls: 7, fours: 0, sixes: 0, strikeRate: 42.9, dismissal: 'b Starc', isOut: true },
      { name: 'J Bumrah', runs: 1, balls: 2, fours: 0, sixes: 0, strikeRate: 50.0, dismissal: 'not out', isOut: false },
    ],
    bowlers: [
      { name: 'M Starc', overs: 10.0, runs: 62, wickets: 3, economy: 6.2 },
      { name: 'J Hazlewood', overs: 10.0, runs: 54, wickets: 1, economy: 5.4 },
      { name: 'P Cummins', overs: 10.0, runs: 66, wickets: 2, economy: 6.6 },
      { name: 'A Zampa', overs: 10.0, runs: 61, wickets: 1, economy: 6.1 },
      { name: 'G Maxwell', overs: 6.0, runs: 39, wickets: 0, economy: 6.5 },
      { name: 'M Marsh', overs: 4.0, runs: 26, wickets: 0, economy: 6.5 },
    ],
    fallOfWickets: ['1-68', '2-104', '3-179', '4-224', '5-256', '6-278', '7-291', '8-304'],
    topScorer: 'V Kohli 84 (71)',
    lastOut: 'K Yadav 3 (7)',
    partnership: '8 (11)',
  },
  secondInnings: {
    teamName: 'AUSTRALIA',
    teamShort: 'AUS',
    runs: 80,
    wickets: 1,
    overs: 12.0,
    scoreAt10: 66,
    runsLast3Overs: 22,
    runsLast5Overs: 34,
    isCompleted: false,
    batters: [
      { name: 'M Marsh', runs: 43, balls: 34, fours: 5, sixes: 2, strikeRate: 126.5, isBatting: true, isOut: false },
      { name: 'T Head', runs: 9, balls: 9, fours: 2, sixes: 0, strikeRate: 100.0, dismissal: 'b Bumrah', isOut: true },
      { name: 'S Smith', runs: 28, balls: 29, fours: 3, sixes: 0, strikeRate: 96.6, isBatting: true, isOut: false },
    ],
    bowlers: [
      { name: 'J Bumrah', overs: 4.0, runs: 18, wickets: 1, economy: 4.5, isCurrent: true },
      { name: 'M Shami', overs: 4.0, runs: 31, wickets: 0, economy: 7.75 },
      { name: 'H Pandya', overs: 2.0, runs: 14, wickets: 0, economy: 7.0 },
      { name: 'K Yadav', overs: 2.0, runs: 17, wickets: 0, economy: 8.5 },
    ],
    fallOfWickets: ['1-37'],
    topScorer: 'M Marsh 43 (34)',
    lastOut: 'T Head 9 (9)',
    partnership: '43 (33)',
  },
};

export const DEMO_FIRST_INNINGS_MATCH: MatchData = {
  id: 'demo-eng-sa-first',
  teamA: 'ENGLAND',
  teamB: 'SOUTH AFRICA',
  seriesLine: "Tri-Nation ODI Series · Match 4 · ODI · Men's",
  venue: 'Chinnaswamy Stadium, Bengaluru',
  dateLabel: 'Sunday 27 Dec 2026',
  tossLine: 'Toss: England won the toss and chose to bat',
  phase: 'first_innings',
  isDemo: true,
  firstInnings: {
    teamName: 'ENGLAND',
    teamShort: 'ENG',
    runs: 112,
    wickets: 2,
    overs: 18.0,
    scoreAt10: 68,
    runsLast3Overs: 21,
    runsLast5Overs: 36,
    isCompleted: false,
    batters: [
      { name: 'P Salt', runs: 44, balls: 31, fours: 6, sixes: 2, strikeRate: 141.9, dismissal: 'c de Kock b Rabada', isOut: true },
      { name: 'B Duckett', runs: 21, balls: 25, fours: 3, sixes: 0, strikeRate: 84.0, dismissal: 'b Jansen', isOut: true },
      { name: 'J Root', runs: 29, balls: 34, fours: 2, sixes: 0, strikeRate: 85.3, isBatting: true, isOut: false },
      { name: 'H Brook', runs: 16, balls: 18, fours: 1, sixes: 1, strikeRate: 88.9, isBatting: true, isOut: false },
    ],
    bowlers: [
      { name: 'K Rabada', overs: 5.0, runs: 28, wickets: 1, economy: 5.6, isCurrent: true },
      { name: 'M Jansen', overs: 5.0, runs: 31, wickets: 1, economy: 6.2 },
      { name: 'L Ngidi', overs: 4.0, runs: 27, wickets: 0, economy: 6.75 },
      { name: 'K Maharaj', overs: 4.0, runs: 24, wickets: 0, economy: 6.0 },
    ],
    fallOfWickets: ['1-48', '2-74'],
    topScorer: 'P Salt 44 (31)',
    lastOut: 'P Salt 44 (31)',
    partnership: '38 (34)',
    battingIndex: 1.04,
    bowlingIndex: 0.99,
  },
};

export const DEMO_INNINGS_BREAK_MATCH: MatchData = {
  ...DEMO_SECOND_INNINGS_MATCH,
  id: 'demo-break-ind-aus',
  phase: 'innings_break',
  secondInnings: undefined,
};

export const DEMO_PAST_PREDICTIONS: PastPrediction[] = [
  {
    id: 'past-1',
    matchTitle: 'INDIA v NEW ZEALAND',
    seriesLine: 'Champions ODI · Final',
    dateLabel: '24 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 298,
    actualFirst: 294,
    marginText: 'Won by 4 wickets',
  },
  {
    id: 'past-2',
    matchTitle: 'AUSTRALIA v SOUTH AFRICA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '22 Dec 2026',
    ourCall: 'AUSTRALIA WINS',
    actualWinner: 'AUSTRALIA',
    won: true,
    projectedFirst: 311,
    actualFirst: 318,
    marginText: 'Won by 32 runs',
  },
  {
    id: 'past-3',
    matchTitle: 'PAKISTAN v ENGLAND',
    seriesLine: 'ODI Series · Match 2',
    dateLabel: '20 Dec 2026',
    ourCall: 'ENGLAND WINS',
    actualWinner: 'ENGLAND',
    won: true,
    projectedFirst: 276,
    actualFirst: 269,
    marginText: 'Won by 6 wickets',
  },
  {
    id: 'past-4',
    matchTitle: 'SRI LANKA v INDIA',
    seriesLine: 'ODI Series · Match 1',
    dateLabel: '18 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 289,
    actualFirst: 285,
    marginText: 'Won by 5 wickets',
  },
  {
    id: 'past-5',
    matchTitle: 'WEST INDIES v AUSTRALIA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '15 Dec 2026',
    ourCall: 'AUSTRALIA WINS',
    actualWinner: 'AUSTRALIA',
    won: true,
    projectedFirst: 264,
    actualFirst: 257,
    marginText: 'Won by 21 runs',
  },
  {
    id: 'past-6',
    matchTitle: 'NEW ZEALAND v BANGLADESH',
    seriesLine: 'ODI Series · Match 2',
    dateLabel: '13 Dec 2026',
    ourCall: 'NEW ZEALAND WINS',
    actualWinner: 'NEW ZEALAND',
    won: true,
    projectedFirst: 302,
    actualFirst: 307,
    marginText: 'Won by 45 runs',
  },
  {
    id: 'past-7',
    matchTitle: 'SOUTH AFRICA v PAKISTAN',
    seriesLine: 'ODI Series · Match 1',
    dateLabel: '10 Dec 2026',
    ourCall: 'SOUTH AFRICA WINS',
    actualWinner: 'SOUTH AFRICA',
    won: true,
    projectedFirst: 281,
    actualFirst: 274,
    marginText: 'Won by 3 wickets',
  },
  {
    id: 'past-8',
    matchTitle: 'ENGLAND v INDIA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '07 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 325,
    actualFirst: 329,
    marginText: 'Won by 18 runs',
  },
  {
    id: 'past-9',
    matchTitle: 'AUSTRALIA v NEW ZEALAND',
    seriesLine: 'Chappell-Hadlee ODI',
    dateLabel: '04 Dec 2026',
    ourCall: 'AUSTRALIA WINS',
    actualWinner: 'AUSTRALIA',
    won: true,
    projectedFirst: 294,
    actualFirst: 288,
    marginText: 'Won by 2 wickets',
  },
  {
    id: 'past-10',
    matchTitle: 'BANGLADESH v SRI LANKA',
    seriesLine: 'ODI Series · Match 3',
    dateLabel: '01 Dec 2026',
    ourCall: 'SRI LANKA WINS',
    actualWinner: 'SRI LANKA',
    won: true,
    projectedFirst: 256,
    actualFirst: 249,
    marginText: 'Won by 5 wickets',
  },
];

export const DEMO_MATCHES: MatchData[] = [
  DEMO_SECOND_INNINGS_MATCH,
  DEMO_FIRST_INNINGS_MATCH,
];

export function loadPastPredictions(): PastPrediction[] {
  try {
    const raw = localStorage.getItem(PAST_STORAGE_KEY);
    if (!raw) return DEMO_PAST_PREDICTIONS;
    const parsed = JSON.parse(raw) as PastPrediction[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEMO_PAST_PREDICTIONS;
    return parsed.slice(0, 10);
  } catch {
    return DEMO_PAST_PREDICTIONS;
  }
}

export function savePastPredictions(list: PastPrediction[]): void {
  try {
    localStorage.setItem(PAST_STORAGE_KEY, JSON.stringify(list.slice(0, 10)));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Latest 10 verified finished International Men's ODIs (Dec 2026).
 * Model A projected scores & Model B winner calls / unbroken-streak overs below were computed
 * by our exact models.ts formulas from verified public Fall-of-Wickets & Powerplay checkpoints.
 * New live International ODIs captured from SportScore automatically prepend with cricket_worm data.
 */
export const RECENT_INTERNATIONAL_ODIS: PastPrediction[] = [
  {
    id: 'intl-nep-kuw-2026-12-21',
    matchTitle: 'NEPAL v KUWAIT',
    seriesLine: 'CWC Qualifier Play-off · 279/6 (50 ov) vs 69 (22.3 ov)',
    dateLabel: '21 Dec 2026',
    ourCall: 'NEPAL WINS',
    actualWinner: 'NEPAL',
    won: true,
    projectedFirst: 269,
    actualFirst: 279,
    scoreDiff: 10,
    minDiff: -6,
    maxDiff: 56,
    evalOverFirst: 48,
    evalScoreFirst: '255/6',
    evalOverSecond: 9,
    evalScoreSecond: '35/4',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Nepal won by 210 runs',
  },
  {
    id: 'intl-can-uga-2026-12-21',
    matchTitle: 'CANADA v UGANDA',
    seriesLine: 'CWC Qualifier Play-off · 264/9 (50 ov) vs 168 (32.1 ov)',
    dateLabel: '21 Dec 2026',
    ourCall: 'CANADA WINS',
    actualWinner: 'CANADA',
    won: true,
    projectedFirst: 262,
    actualFirst: 264,
    scoreDiff: 2,
    minDiff: 1,
    maxDiff: -40,
    evalOverFirst: 49,
    evalScoreFirst: '260/9',
    evalOverSecond: 10,
    evalScoreSecond: '67/4',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Canada won by 96 runs',
  },
  {
    id: 'intl-uae-nam-2026-12-20',
    matchTitle: 'UAE v NAMIBIA',
    seriesLine: 'CWC Qualifier Play-off · 228/8 (50 ov) vs 207/8 (50 ov)',
    dateLabel: '20 Dec 2026',
    ourCall: 'UAE WINS',
    actualWinner: 'UAE',
    won: true,
    projectedFirst: 228,
    actualFirst: 228,
    scoreDiff: 0,
    minDiff: 0,
    maxDiff: -52,
    evalOverFirst: 48,
    evalScoreFirst: '219/6',
    evalOverSecond: 10,
    evalScoreSecond: '40/0',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'UAE won by 21 runs',
  },
  {
    id: 'intl-ind-sl-3rd-2026-12-19',
    matchTitle: 'INDIA v SRI LANKA',
    seriesLine: '3rd ODI, Ahmedabad · SL 311/5 vs IND 314/1 (47.2 ov)',
    dateLabel: '19 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 302,
    actualFirst: 311,
    scoreDiff: 9,
    minDiff: 9,
    maxDiff: 51,
    evalOverFirst: 48,
    evalScoreFirst: '289/5',
    evalOverSecond: 10,
    evalScoreSecond: '73/1',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'India won by 9 wickets',
  },
  {
    id: 'intl-nep-nam-2026-12-18',
    matchTitle: 'NEPAL v NAMIBIA',
    seriesLine: 'CWC Qualifier Play-off · 240/8 (50 ov) vs 232 (50 ov)',
    dateLabel: '18 Dec 2026',
    ourCall: 'NEPAL WINS',
    actualWinner: 'NEPAL',
    won: true,
    projectedFirst: 238,
    actualFirst: 240,
    scoreDiff: 2,
    minDiff: 2,
    maxDiff: 51,
    evalOverFirst: 49,
    evalScoreFirst: '235/7',
    evalOverSecond: 5,
    evalScoreSecond: '15/1',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Nepal won by 8 runs',
  },
  {
    id: 'intl-ind-sl-2nd-2026-12-16',
    matchTitle: 'INDIA v SRI LANKA',
    seriesLine: '2nd ODI, Bengaluru · IND 397/8 vs SL 301 (39.4 ov)',
    dateLabel: '16 Dec 2026',
    ourCall: 'INDIA WINS',
    actualWinner: 'INDIA',
    won: true,
    projectedFirst: 401,
    actualFirst: 397,
    scoreDiff: -4,
    minDiff: -4,
    maxDiff: 63,
    evalOverFirst: 49,
    evalScoreFirst: '396/7',
    evalOverSecond: 7,
    evalScoreSecond: '49/1',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'India won by 96 runs',
  },
  {
    id: 'intl-ind-sl-1st-2026-12-13',
    matchTitle: 'INDIA v SRI LANKA',
    seriesLine: '1st ODI, Visakhapatnam · IND 340 vs SL 345/4 (42.1 ov)',
    dateLabel: '13 Dec 2026',
    ourCall: 'SRI LANKA WINS',
    actualWinner: 'SRI LANKA',
    won: true,
    projectedFirst: 345,
    actualFirst: 340,
    scoreDiff: -5,
    minDiff: -5,
    maxDiff: -24,
    evalOverFirst: 49,
    evalScoreFirst: '339/8',
    evalOverSecond: 36,
    evalScoreSecond: '294/3',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Sri Lanka won by 6 wickets',
  },
  {
    id: 'intl-nep-jer-2026-12-12',
    matchTitle: 'NEPAL v JERSEY',
    seriesLine: 'CWC Qualifier Play-off · JER 168/9 vs NEP 172/7 (39.2 ov)',
    dateLabel: '12 Dec 2026',
    ourCall: 'NEPAL WINS',
    actualWinner: 'NEPAL',
    won: true,
    projectedFirst: 172,
    actualFirst: 168,
    scoreDiff: -4,
    minDiff: -4,
    maxDiff: -120,
    evalOverFirst: 48,
    evalScoreFirst: '163/7',
    evalOverSecond: 11,
    evalScoreSecond: '44/3',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Nepal won by 3 wickets',
  },
  {
    id: 'intl-nam-kuw-2026-12-10',
    matchTitle: 'NAMIBIA v KUWAIT',
    seriesLine: 'CWC Qualifier Play-off · 391/5 (50 ov) vs 151 (33.5 ov)',
    dateLabel: '10 Dec 2026',
    ourCall: 'NAMIBIA WINS',
    actualWinner: 'NAMIBIA',
    won: true,
    projectedFirst: 389,
    actualFirst: 391,
    scoreDiff: 2,
    minDiff: 0,
    maxDiff: 17,
    evalOverFirst: 49,
    evalScoreFirst: '381/5',
    evalOverSecond: 5,
    evalScoreSecond: '25/3',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Namibia won by 240 runs',
  },
  {
    id: 'intl-nam-ita-2026-12-06',
    matchTitle: 'NAMIBIA v ITALY',
    seriesLine: 'CWC Qualifier Play-off · 271/4 (47 ov) vs 112 (24.4 ov)',
    dateLabel: '06 Dec 2026',
    ourCall: 'NAMIBIA WINS',
    actualWinner: 'NAMIBIA',
    won: true,
    projectedFirst: 300,
    actualFirst: 271,
    scoreDiff: -29,
    minDiff: -4,
    maxDiff: -29,
    evalOverFirst: 46,
    evalScoreFirst: '269/4',
    evalOverSecond: 7,
    evalScoreSecond: '38/4',
    isRealData: true,
    isInternational: true,
    hasPrediction: true,
    marginText: 'Namibia won by 159 runs',
  },
];

export function loadIntlHistory(): PastPrediction[] {
  try {
    const raw = localStorage.getItem(INTL_HISTORY_STORAGE_KEY);
    if (!raw) return RECENT_INTERNATIONAL_ODIS;
    const parsed = JSON.parse(raw) as PastPrediction[];
    if (!Array.isArray(parsed) || parsed.length === 0) return RECENT_INTERNATIONAL_ODIS;
    return parsed.slice(0, 10);
  } catch {
    return RECENT_INTERNATIONAL_ODIS;
  }
}

export function mergeAndSaveIntlHistory(freshIntl: PastPrediction[]): PastPrediction[] {
  const existing = loadIntlHistory();
  if (freshIntl.length === 0) return existing;

  const seen = new Set<string>();
  const merged: PastPrediction[] = [];
  for (const item of [...freshIntl, ...existing]) {
    const key = `${item.id}|${item.dateLabel}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({ ...item, isInternational: true });
    if (merged.length >= 10) break;
  }

  try {
    localStorage.setItem(INTL_HISTORY_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }
  return merged;
}

export interface VerifiedUpcomingFixture {
  id: string;
  matchTitle: string;
  seriesLine: string;
  isoTime: string; // e.g. 2027-01-03T14:00:00+05:30
  venue: string;
}

/**
 * Verified upcoming International Men's ODIs (fallback when SportScore's free same-day
 * widget endpoint returns no upcoming fixtures).
 */
export const VERIFIED_UPCOMING_ODIS: VerifiedUpcomingFixture[] = [
  {
    id: 'up-ind-zim-1-2027-01-03',
    matchTitle: 'INDIA v ZIMBABWE',
    seriesLine: '1st ODI · Zimbabwe tour of India · Eden Gardens, Kolkata',
    isoTime: '2027-01-03T14:00:00+05:30',
    venue: 'Eden Gardens, Kolkata',
  },
  {
    id: 'up-ind-zim-2-2027-01-06',
    matchTitle: 'INDIA v ZIMBABWE',
    seriesLine: '2nd ODI · Zimbabwe tour of India · Hyderabad',
    isoTime: '2027-01-06T14:00:00+05:30',
    venue: 'Hyderabad',
  },
  {
    id: 'up-ind-zim-3-2027-01-09',
    matchTitle: 'INDIA v ZIMBABWE',
    seriesLine: '3rd ODI · Zimbabwe tour of India · Wankhede Stadium, Mumbai',
    isoTime: '2027-01-09T14:00:00+05:30',
    venue: 'Wankhede Stadium, Mumbai',
  },
];

export function getIstDateKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD
}

export function getUpcomingLabelPrefix(
  iso?: string,
): 'NEXT MATCH TODAY' | 'NEXT MATCH TOMORROW' | 'NEXT MATCH' {
  if (!iso) return 'NEXT MATCH';
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return 'NEXT MATCH';
  const now = new Date();
  const todayKey = getIstDateKey(now);
  const tomorrowKey = getIstDateKey(new Date(now.getTime() + 86_400_000));
  const targetKey = getIstDateKey(target);
  if (targetKey === todayKey) return 'NEXT MATCH TODAY';
  if (targetKey === tomorrowKey) return 'NEXT MATCH TOMORROW';
  return 'NEXT MATCH';
}

export function getNextVerifiedInternationalOdi() {
  const nowMs = Date.now();
  const next = VERIFIED_UPCOMING_ODIS.find((f) => new Date(f.isoTime).getTime() > nowMs - 3 * 3600_000);
  if (!next) return null;
  const d = new Date(next.isoTime);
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
  return {
    id: next.id,
    matchTitle: next.matchTitle,
    seriesLine: next.seriesLine,
    venue: next.venue,
    isoTime: next.isoTime,
    labelPrefix: getUpcomingLabelPrefix(next.isoTime),
    dateTimeIst: `${datePart} · ${timePart} IST`,
  };
}
