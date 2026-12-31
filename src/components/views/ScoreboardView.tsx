import { formatOversDisplay } from '../../lib/models';
import { InningsData, MatchData } from '../../types/cricket';

interface ScoreboardViewProps {
  match: MatchData;
  teamIndex: 0 | 1; // 0 = first innings, 1 = second innings
  isInningsBreak?: boolean;
  onShowProjectedHistory?: () => void;
  isStreamMode?: boolean;
}

function InningsTable({ innings }: { innings: InningsData }) {
  const topBatters = innings.batters.slice(0, 11);
  const topBowlers = innings.bowlers.slice(0, 7);

  return (
    <div className="w-full h-full px-12 py-2 flex flex-col justify-start font-sans">
      <div className="flex items-baseline justify-center gap-8 mb-3">
        <span className="text-[#FFD700] text-[44px] font-bold">{innings.teamName}</span>
        <span className="text-[#00F5FF] text-[52px] font-bold tabular-nums">
          {innings.runs}/{innings.wickets}
        </span>
        <span className="text-[#FFD700]/90 text-[32px] font-medium tabular-nums">
          ({formatOversDisplay(innings.overs)} ov)
        </span>
      </div>

      <div className="grid grid-cols-12 gap-8 items-start flex-1 min-h-0">
        {/* BATTING TABLE */}
        <div className="col-span-7">
          <div className="grid grid-cols-12 text-[22px] text-[#FFD700] border-b border-[#FFD700]/60 pb-1.5 font-bold tracking-wide">
            <div className="col-span-5 text-left">BATTER</div>
            <div className="col-span-2 text-right">R</div>
            <div className="col-span-1 text-right">B</div>
            <div className="col-span-1 text-right">4s</div>
            <div className="col-span-1 text-right">6s</div>
            <div className="col-span-2 text-right">SR</div>
          </div>
          <div className="divide-y divide-[#FFD700]/20">
            {topBatters.length > 0 ? (
              topBatters.map((b) => (
                <div
                  key={b.name}
                  className="grid grid-cols-12 text-[22px] py-1 items-center tabular-nums leading-snug"
                >
                  <div className="col-span-5 text-left truncate text-[#FFD700]">
                    {b.name}
                    {b.isBatting && !b.isOut ? '*' : ''}
                  </div>
                  <div className="col-span-2 text-right font-bold text-[#00F5FF]">{b.runs}</div>
                  <div className="col-span-1 text-right text-[#FFD700]/95">{b.balls}</div>
                  <div className="col-span-1 text-right text-[#FFD700]/95">{b.fours}</div>
                  <div className="col-span-1 text-right text-[#FFD700]/95">{b.sixes}</div>
                  <div className="col-span-2 text-right text-[#FFD700]/95">{b.strikeRate.toFixed(1)}</div>
                </div>
              ))
            ) : (
              <div className="py-12 text-[#FFD700]/90 text-[26px]">Scorecard data loading...</div>
            )}
          </div>
        </div>

        {/* BOWLING TABLE */}
        <div className="col-span-5">
          <div className="grid grid-cols-10 text-[22px] text-[#FFD700] border-b border-[#FFD700]/60 pb-1.5 font-bold tracking-wide">
            <div className="col-span-4 text-left">BOWLER</div>
            <div className="col-span-2 text-right">O</div>
            <div className="col-span-1 text-right">R</div>
            <div className="col-span-1 text-right">W</div>
            <div className="col-span-2 text-right">ECON</div>
          </div>
          <div className="divide-y divide-[#FFD700]/20">
            {topBowlers.length > 0 ? (
              topBowlers.map((bw) => (
                <div
                  key={bw.name}
                  className="grid grid-cols-10 text-[23px] py-2 items-center tabular-nums"
                >
                  <div className="col-span-4 text-left truncate text-[#FFD700]">
                    {bw.name}
                    {bw.isCurrent ? '*' : ''}
                  </div>
                  <div className="col-span-2 text-right text-[#FFD700]/95">
                    {formatOversDisplay(bw.overs)}
                  </div>
                  <div className="col-span-1 text-right text-[#FFD700]/95">{bw.runs}</div>
                  <div className="col-span-1 text-right font-bold text-[#39FF14]">{bw.wickets}</div>
                  <div className="col-span-2 text-right text-[#FFD700]/95">{bw.economy.toFixed(2)}</div>
                </div>
              ))
            ) : (
              <div className="py-12 text-[#FFD700]/90 text-[26px]">Bowling figures loading...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ScoreboardView({
  match,
  teamIndex,
  isInningsBreak = false,
  onShowProjectedHistory,
  isStreamMode = false,
}: ScoreboardViewProps) {
  const showSecond = !isInningsBreak && teamIndex === 1 && Boolean(match.secondInnings);
  const innings = showSecond && match.secondInnings ? match.secondInnings : match.firstInnings;
  const target = match.target ?? match.firstInnings.runs + 1;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center font-sans">
      <div className="w-full max-w-[1840px] px-12 flex items-center justify-center gap-10 mb-1 relative">
        <span className="text-[#FFD700] text-[34px] tracking-[0.2em] font-bold uppercase">
          {isInningsBreak ? 'INNINGS BREAK' : 'FULL SCORECARD'}
        </span>
        {isInningsBreak && (
          <span className="text-[#39FF14] text-[38px] font-bold tabular-nums">
            TARGET {target}
          </span>
        )}
        {isInningsBreak && !isStreamMode && onShowProjectedHistory && (
          <div className="absolute right-12 flex items-center gap-2 font-georgia">
            <div className="px-4 py-1.5 bg-[#FFD700] text-black text-[18px] font-bold uppercase tracking-wide whitespace-nowrap">
              Scoreboard
            </div>
            <button
              type="button"
              onClick={onShowProjectedHistory}
              className="px-4 py-1.5 border border-[#FFD700]/70 text-[#FFD700] hover:bg-[#FFD700]/20 text-[18px] font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap"
            >
              Projected History
            </button>
          </div>
        )}
      </div>
      <div className="flex-1 w-full min-h-0">
        <InningsTable innings={innings} />
      </div>
    </div>
  );
}
