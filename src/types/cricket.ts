export type MatchPhase = 'first_innings' | 'innings_break' | 'second_innings' | 'completed';

export type ActiveView =
  | 'match'
  | 'innings_break'
  | 'scoreboard'
  | 'past_predictions';

export interface BatterRow {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  dismissal?: string;
  isOut?: boolean;
  isBatting?: boolean;
}

export interface BowlerRow {
  name: string;
  overs: number;
  runs: number;
  wickets: number;
  economy: number;
  isCurrent?: boolean;
}

export interface InningsData {
  teamName: string;
  teamShort?: string;
  runs: number;
  wickets: number;
  overs: number; // decimal cricket overs (e.g., 12.3 means 12 overs 3 balls)
  scoreAt10?: number;
  runsLast3Overs?: number;
  runsLast5Overs?: number;
  batters: BatterRow[];
  bowlers: BowlerRow[];
  fallOfWickets: string[]; // e.g. ["1-23", "2-45"]
  lastOut?: string; // e.g. "T Head 9 (9)"
  partnership?: string; // e.g. "41 (33)"
  topScorer?: string; // e.g. "M Marsh 41 (34)"
  battingIndex?: number; // BI (default 1.0)
  bowlingIndex?: number; // BOI (default 1.0)
  lockedProjectedScore?: number; // Frozen projected score from last completed over before finish
  isCompleted?: boolean;
}

export interface ProjectedScoreCheckpoint {
  over: number; // 5, 10, 15, 20, 25, 30, 35, 40, 41..49
  runs: number;
  wickets: number;
  projected: number;
}

export interface MatchData {
  id: string;
  teamA: string; // batting first
  teamB: string; // chasing
  seriesLine: string;
  venue: string;
  dateLabel: string;
  tossLine: string;
  phase: MatchPhase;
  target?: number;
  firstInnings: InningsData;
  secondInnings?: InningsData;
  isDemo?: boolean;
  updatedAt?: string;
  finalWinner?: string;
  firstInningsHistory?: ProjectedScoreCheckpoint[];
  winnerStreakOver?: number;
  winnerStreakScore?: string;
}

export interface PastPrediction {
  id: string;
  matchTitle: string;
  seriesLine: string;
  dateLabel: string;
  ourCall: string;
  actualWinner: string;
  won: boolean;
  projectedFirst?: number;
  actualFirst?: number;
  scoreDiff?: number; // actualFirst - projectedFirst (final pre-end diff)
  minDiff?: number; // closest signed diff (smallest |actual - projected|) across overs 5..evalOverFirst
  maxDiff?: number; // farthest signed diff (largest |actual - projected|) across overs 5..evalOverFirst
  evalOverFirst?: number; // over at which Model A projection was frozen
  evalScoreFirst?: string; // e.g. "234/6" at evalOverFirst
  evalOverSecond?: number; // over at which Model B winner call was evaluated
  evalScoreSecond?: string; // e.g. "25/1" at evalOverSecond
  isRealData?: boolean; // true when pulled live from SportScore API
  isInternational?: boolean; // true for international ODIs
  hasPrediction?: boolean; // false when verified result has no pre-end live/worm prediction
  marginText?: string;
}

export interface UpcomingMatch {
  id: string;
  matchTitle: string;
  seriesLine: string;
  dateTimeIst: string;
  venue?: string;
  isoTime?: string;
  labelPrefix?: 'NEXT MATCH TODAY' | 'NEXT MATCH TOMORROW' | 'NEXT MATCH';
}
