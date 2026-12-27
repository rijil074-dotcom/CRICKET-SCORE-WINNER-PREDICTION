import { formatOrdinal } from '../../lib/models';
import { PastPrediction, UpcomingMatch } from '../../types/cricket';

export type PastSubPage = 'local_score' | 'local_winner' | 'intl_score' | 'intl_winner';

interface PastPredictionsViewProps {
  predictions: PastPrediction[];
  intlMatches?: PastPrediction[];
  spotlightIndex: number;
  subPage: PastSubPage;
  nextMatch?: UpcomingMatch | null;
  onSelectSubPage?: (page: PastSubPage) => void;
  isStreamMode?: boolean;
}

export function PastPredictionsView({
  predictions,
  intlMatches = [],
  spotlightIndex,
  subPage,
  nextMatch,
  onSelectSubPage,
  isStreamMode = false,
}: PastPredictionsViewProps) {
  const isIntl = subPage === 'intl_score' || subPage === 'intl_winner';
  const isScorePage = subPage === 'local_score' || subPage === 'intl_score';

  const list = (isIntl ? intlMatches : predictions).slice(0, 10);
  const spotlight = list[spotlightIndex % Math.max(1, list.length)];

  const wonCount = list.filter((p) => p.hasPrediction !== false && p.won).length;
  const headingPrefix = isIntl ? 'INTERNATIONAL ODIs (10)' : 'RECENT 50-OVER MATCHES (10)';

  const formatSigned = (val?: number): string => {
    if (val === undefined) return '—';
    return val > 0 ? `+${val}` : String(val);
  };

  return (
    <div className="w-full h-full px-12 py-2 flex flex-col items-center justify-center text-center overflow-hidden">
      {/* NO LIVE MATCHES + NEXT MATCH BANNER */}
      <div className="w-full pb-2 mb-1.5 border-b border-[#FFD700]/40 flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
        <span className="cyan-bright font-bold text-[24px] tracking-wider uppercase whitespace-nowrap">
          NO LIVE ODI MATCHES RIGHT NOW
        </span>
        {nextMatch ? (
          <span className="gold-3d font-bold text-[22px] whitespace-nowrap">
            · {nextMatch.labelPrefix ?? 'NEXT MATCH'}: {nextMatch.matchTitle} ({nextMatch.dateTimeIst})
          </span>
        ) : (
          <span className="gold-3d-sm text-[21px] whitespace-nowrap">
            · Next ODI match details update automatically from SportScore
          </span>
        )}
      </div>

      {/* 4-PAGE TAB INDICATOR (Local Score / Local Winner / Intl Score / Intl Winner) */}
      <div className="flex items-center justify-center gap-3 mb-2 font-sans text-[17px]">
        {(
          [
            { id: 'local_score' as PastSubPage, label: '1. Local Score' },
            { id: 'local_winner' as PastSubPage, label: '2. Local Winner' },
            { id: 'intl_score' as PastSubPage, label: '3. Intl 10 Score' },
            { id: 'intl_winner' as PastSubPage, label: '4. Intl 10 Winner' },
          ]
        ).map((tab) => {
          const active = subPage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={isStreamMode || !onSelectSubPage}
              onClick={() => onSelectSubPage?.(tab.id)}
              className={`px-4 py-1 border tracking-wide transition-colors ${
                active
                  ? 'bg-[#FFD700] text-black border-[#FFD700] font-bold'
                  : 'bg-black text-[#FFD700]/80 border-[#FFD700]/40 hover:border-[#FFD700] hover:text-[#FFD700]'
              } ${!isStreamMode && onSelectSubPage ? 'cursor-pointer' : 'cursor-default'}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {isScorePage ? (
        /* SCORE PREDICTION HISTORY (Local or International) */
        <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center">
          <div className="flex items-baseline justify-center gap-6 mb-2">
            <span className="gold-3d text-[38px] font-bold tracking-[0.14em] uppercase leading-tight">
              {headingPrefix} — SCORE PREDICTION
            </span>
          </div>

          <div className="w-full grid grid-cols-2 gap-x-8 font-sans">
            {[list.slice(0, 5), list.slice(5, 10)].map((chunk, colIdx) => (
              <div key={colIdx} className="w-full">
                <div className="grid grid-cols-12 text-[17px] text-[#FFD700] border-b border-[#FFD700]/65 pb-1 font-bold tracking-wide">
                  <div className="col-span-5 text-left">MATCH</div>
                  <div className="col-span-1 text-right">PRED</div>
                  <div className="col-span-2 text-right">ACTUAL</div>
                  <div className="col-span-2 text-right">MIN DIFF</div>
                  <div className="col-span-2 text-right">MAX DIFF</div>
                </div>
                <div className="divide-y divide-[#FFD700]/20">
                  {chunk.map((p, rowIdx) => {
                    const globalIdx = colIdx * 5 + rowIdx;
                    const hasPred = p.hasPrediction !== false && p.projectedFirst !== undefined;
                    const pred = p.projectedFirst ?? 0;
                    const actual = p.actualFirst ?? 0;
                    const fallbackDiff = hasPred ? p.scoreDiff ?? actual - pred : undefined;
                    const rowMinDiff = hasPred ? p.minDiff ?? fallbackDiff : undefined;
                    const rowMaxDiff = hasPred ? p.maxDiff ?? fallbackDiff : undefined;
                    const isSpot = globalIdx === spotlightIndex % Math.max(1, list.length);
                    return (
                      <div
                        key={p.id}
                        className={`grid grid-cols-12 text-[21px] py-2 items-center tabular-nums ${
                          isSpot ? 'bg-[#FFD700]/10' : ''
                        }`}
                      >
                        <div className="col-span-5 text-left min-w-0 pr-2">
                          <div className="truncate text-[#FFD700] font-medium leading-tight">
                            {globalIdx + 1}. {p.matchTitle}
                            {isIntl && p.dateLabel ? (
                              <span className="text-[14px] text-[#FFD700]/65 font-normal ml-1.5">
                                {p.dateLabel}
                              </span>
                            ) : null}
                          </div>
                          {p.evalOverFirst !== undefined && (
                            <div className="text-[14px] text-[#00F5FF]/85 truncate leading-tight mt-0.5">
                              Predicted on {formatOrdinal(p.evalOverFirst)} over
                              {p.evalScoreFirst ? ` (${p.evalScoreFirst})` : ''}
                            </div>
                          )}
                        </div>
                        <div className="col-span-1 text-right font-bold text-[#00F5FF]">
                          {hasPred ? pred : 'N/A'}
                        </div>
                        <div className="col-span-2 text-right font-bold text-[#FFD700]">
                          {actual}
                        </div>
                        <div className="col-span-2 text-right font-bold text-[#39FF14]">
                          {hasPred ? formatSigned(rowMinDiff) : 'N/A'}
                        </div>
                        <div className="col-span-2 text-right font-bold text-[#ff7847]">
                          {hasPred ? formatSigned(rowMaxDiff) : 'N/A'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2.5 text-[#FFD700]/80 text-[18px] font-sans">
            {isIntl
              ? 'Dec 2026 International ODIs · Model A computed from verified Fall-of-Wickets checkpoints (new live International ODIs auto-update via SportScore)'
              : 'Real finished 50-over matches via SportScore · Model A score predicted at over 49 (or previous completed over) vs actual total'}
          </div>
        </div>
      ) : (
        /* WINNER PREDICTION HISTORY (Local or International) */
        <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center">
          <div className="flex items-baseline justify-center gap-6 mb-2">
            <span className="gold-3d text-[38px] font-bold tracking-[0.14em] uppercase leading-tight">
              {headingPrefix} — WINNER PREDICTION
            </span>
            <span className="neon-bright text-[26px] font-bold tabular-nums whitespace-nowrap">
              {wonCount} / {list.length} right
            </span>
          </div>

          {spotlight && (
            <div className="w-full py-2 px-6 mb-2.5 border-y border-[#FFD700]/55 flex items-center justify-between gap-6">
              <div className="text-left min-w-0 flex-1">
                <div className="gold-3d text-[30px] font-bold leading-tight truncate">
                  {spotlight.matchTitle}
                </div>
                <div className="gold-3d-sm text-[19px] leading-tight truncate mt-0.5">
                  {spotlight.seriesLine}
                  {spotlight.dateLabel ? ` · ${spotlight.dateLabel}` : ''}
                </div>
                {spotlight.marginText && (
                  <div className="gold-3d-sm text-[18px] leading-tight truncate opacity-90">
                    {spotlight.marginText}
                  </div>
                )}
              </div>

              <div className="text-center whitespace-nowrap">
                <div className="cyan-bright text-[32px] font-bold leading-none">
                  Call: {spotlight.ourCall}
                </div>
                {spotlight.evalOverSecond !== undefined && (
                  <div className="text-[#FFD700] text-[18px] font-sans font-semibold mt-1 tabular-nums">
                    Predicted on {formatOrdinal(spotlight.evalOverSecond)} over
                    {spotlight.evalScoreSecond ? ` (${spotlight.evalScoreSecond})` : ''}
                  </div>
                )}
              </div>

              <div
                className={`text-[30px] font-bold leading-none whitespace-nowrap ${
                  spotlight.won ? 'neon-bright' : 'danger-bright'
                }`}
              >
                {spotlight.won ? 'Our prediction won' : 'Our prediction failed'}
              </div>
            </div>
          )}

          <div className="w-full grid grid-cols-2 gap-x-10 gap-y-1 text-[21px] tabular-nums font-sans">
            {list.map((p, idx) => {
              const isActive = idx === spotlightIndex % Math.max(1, list.length);
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-4 py-1.5 border-b border-[#FFD700]/25 ${
                    isActive ? 'bg-[#FFD700]/10' : ''
                  }`}
                >
                  <div className="text-left min-w-0 flex-1 pr-2">
                    <div className="truncate text-[#FFD700] font-medium leading-tight">
                      {idx + 1}. {p.matchTitle}
                      {isIntl && p.dateLabel ? (
                        <span className="text-[14px] text-[#FFD700]/65 font-normal ml-2">
                          {p.dateLabel}
                        </span>
                      ) : null}
                    </div>
                    {p.evalOverSecond !== undefined && (
                      <div className="text-[14px] text-[#00F5FF]/85 truncate leading-tight mt-0.5">
                        Predicted on {formatOrdinal(p.evalOverSecond)} over
                        {p.evalScoreSecond ? ` (${p.evalScoreSecond})` : ''}
                      </div>
                    )}
                  </div>
                  <div className="text-[#00F5FF] font-bold whitespace-nowrap px-2">
                    {p.ourCall}
                  </div>
                  <div
                    className={`font-bold whitespace-nowrap ${
                      p.won ? 'text-[#39FF14]' : 'text-[#ff2d2d]'
                    }`}
                  >
                    {p.won ? 'WON' : 'FAILED'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 text-[#FFD700]/80 text-[18px] font-sans">
            {isIntl
              ? 'Dec 2026 International ODIs · Model B unbroken streak over computed from verified Fall-of-Wickets & Powerplay checkpoints'
              : 'Real finished 50-over matches via SportScore · Model B unbroken streak over from over 5 onward'}
          </div>
        </div>
      )}
    </div>
  );
}
