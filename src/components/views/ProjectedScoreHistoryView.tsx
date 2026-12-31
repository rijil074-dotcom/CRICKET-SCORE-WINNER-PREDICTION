import { formatOversDisplay } from '../../lib/models';
import { getFirstInningsProjectionHistory } from '../../lib/predictionLock';
import { MatchData, ProjectedScoreCheckpoint } from '../../types/cricket';

interface ProjectedScoreHistoryViewProps {
  match: MatchData;
  onShowScoreboard?: () => void;
  isStreamMode?: boolean;
}

const LEFT_OVERS = [5, 10, 15, 20, 25, 30, 35, 40];
const RIGHT_OVERS = [41, 42, 43, 44, 45, 46, 47, 48, 49];

function formatSignedDiff(diff: number): string {
  if (diff > 0) return `+${diff}`;
  return String(diff);
}

function getDiffClass(diff: number): string {
  const abs = Math.abs(diff);
  if (abs <= 10) return 'neon-bright';
  if (abs <= 25) return 'cyan-bright';
  return 'text-[#ff7847] drop-shadow-[0_2px_0_#6b2200]';
}

function CheckpointTable({
  heading,
  overs,
  byOver,
  actualTotal,
}: {
  heading: string;
  overs: number[];
  byOver: Map<number, ProjectedScoreCheckpoint>;
  actualTotal: number;
}) {
  return (
    <div className="flex-1 min-w-0 border border-[#FFD700]/65 bg-black/95 overflow-hidden">
      <div className="bg-[#FFD700]/15 border-b border-[#FFD700]/55 py-1.5 text-center gold-3d-sm font-bold text-[21px] tracking-[0.18em] uppercase">
        {heading}
      </div>
      <table className="w-full table-fixed border-collapse tabular-nums">
        <thead>
          <tr className="border-b border-[#FFD700]/50 bg-[#FFD700]/8 gold-3d-sm text-[19px] uppercase tracking-wider">
            <th className="py-1.5 px-2 text-center font-bold w-[16%]">Over</th>
            <th className="py-1.5 px-2 text-center font-bold w-[20%]">Score</th>
            <th className="py-1.5 px-2 text-center font-bold w-[22%]">Projected</th>
            <th className="py-1.5 px-2 text-center font-bold w-[20%]">Actual</th>
            <th className="py-1.5 px-2 text-center font-bold w-[22%]">Diff (+/-)</th>
          </tr>
        </thead>
        <tbody>
          {overs.map((ov, idx) => {
            const cp = byOver.get(ov);
            const diff = cp ? actualTotal - cp.projected : null;
            return (
              <tr
                key={ov}
                className={`border-b border-[#FFD700]/22 text-[25px] leading-tight ${
                  idx % 2 === 1 ? 'bg-[#FFD700]/[0.04]' : ''
                }`}
              >
                <td className="py-1.5 px-2 text-center gold-3d-sm font-bold">{ov}</td>
                <td className="py-1.5 px-2 text-center gold-3d-sm">
                  {cp ? `${cp.runs}/${cp.wickets}` : '—'}
                </td>
                <td className="py-1.5 px-2 text-center cyan-bright font-bold">
                  {cp ? cp.projected : '—'}
                </td>
                <td className="py-1.5 px-2 text-center gold-3d font-bold">
                  {cp ? actualTotal : '—'}
                </td>
                <td
                  className={`py-1.5 px-2 text-center font-bold ${
                    diff !== null ? getDiffClass(diff) : 'gold-3d-sm'
                  }`}
                >
                  {diff !== null ? formatSignedDiff(diff) : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ProjectedScoreHistoryView({
  match,
  onShowScoreboard,
  isStreamMode = false,
}: ProjectedScoreHistoryViewProps) {
  const fi = match.firstInnings;
  const actualTotal = fi.runs;
  const target = match.target ?? actualTotal + 1;
  const checkpoints = getFirstInningsProjectionHistory(match);

  const byOver = new Map<number, ProjectedScoreCheckpoint>();
  for (const cp of checkpoints) {
    byOver.set(cp.over, cp);
  }

  return (
    <div className="w-full h-full px-8 py-2.5 flex flex-col items-center justify-center overflow-hidden">
      {/* Header Row */}
      <div className="w-full max-w-[1840px] flex items-center justify-between gap-4 pb-1.5">
        <div className="text-left">
          <div className="gold-3d font-bold text-[36px] tracking-wider uppercase leading-none">
            PROJECTED SCORE HISTORY
          </div>
          <div className="gold-3d-sm text-[23px] font-bold mt-1 tabular-nums leading-tight">
            {fi.teamName} Final: {fi.runs}/{fi.wickets} ({formatOversDisplay(fi.overs)} ov)
            <span className="mx-3 text-[#FFD700]/60">·</span>
            <span className="cyan-bright">Target: {target}</span>
            <span className="mx-3 text-[#FFD700]/60">·</span>
            <span className="text-[20px]">Diff = Actual − Projected</span>
          </div>
        </div>

        {!isStreamMode && onShowScoreboard && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onShowScoreboard}
              className="px-4 py-1.5 border border-[#FFD700]/70 text-[#FFD700] hover:bg-[#FFD700]/20 text-[19px] font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
            >
              Scoreboard
            </button>
            <div className="px-4 py-1.5 bg-[#FFD700] text-black text-[19px] font-bold uppercase tracking-wide whitespace-nowrap">
              Projected History
            </div>
          </div>
        )}
      </div>

      {/* 2-Column Split Tables: Overs 5-40 (step 5) | Overs 41-49 (step 1) */}
      <div className="w-full max-w-[1840px] flex items-start justify-between gap-6 mt-1">
        <CheckpointTable
          heading="Overs 5 – 40 (Every 5 Overs)"
          overs={LEFT_OVERS}
          byOver={byOver}
          actualTotal={actualTotal}
        />
        <CheckpointTable
          heading="Overs 41 – 49 (Every Over)"
          overs={RIGHT_OVERS}
          byOver={byOver}
          actualTotal={actualTotal}
        />
      </div>
    </div>
  );
}
