import React from 'react';
import { AdmissionYear, Program, University } from '../types';
import { YEARS_DESC, effectiveLowSum, prefLabel } from '../utils/scoring';

/** Chronological order (oldest left -> newest right) for intuitive trend curves */
const YEARS_ASC: AdmissionYear[] = ['2024/25', '2025/26', '2026/27'];

const CHART_YR_LABEL: Record<AdmissionYear, string> = {
  '2024/25': '24/25',
  '2025/26': '25/26',
  '2026/27': '26/27',
};

/**
 * Program-level Range/Dumbbell Chart — CHRONOLOGICAL LEFT TO RIGHT (24/25 → 25/26 → 26/27 最新)
 */
export const ProgramTrendChart: React.FC<{
  prog: Program;
  userTotal: number | null;
}> = ({ prog, userTotal }) => {
  const W = 480;
  const H = 225;
  const padL = 42;
  const padR = 48;
  const padT = 26;
  const padB = 56;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const points = YEARS_ASC.map((y, idx) => {
    const rec = prog.years[y];
    const lo = effectiveLowSum(rec);
    const hi = rec?.hi_sum ?? null;
    const n = rec?.admitted ?? null;
    const pref = rec?.min_pref ?? null;
    const x = padL + 30 + ((chartW - 60) / 2) * idx;
    return { y, x, lo, hi, n, pref, shared: rec?.shared ?? false, isLatest: y === '2026/27' };
  });

  const allVals: number[] = [];
  points.forEach((p) => {
    if (p.lo !== null) allVals.push(p.lo);
    if (p.hi !== null) allVals.push(p.hi);
  });
  if (userTotal !== null) allVals.push(userTotal);

  if (allVals.length === 0) {
    return (
      <div className="h-36 flex items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 text-sm text-gray-500">
        该专业近 3 年均无录取成绩记录，暂无波动图
      </div>
    );
  }

  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const yMin = Math.max(3, Math.floor(rawMin) - 2);
  const yMax = Math.min(21, Math.ceil(rawMax) + 2);
  const span = Math.max(4, yMax - yMin);
  const toY = (v: number) => padT + chartH - ((v - yMin) / span) * chartH;

  const step = span <= 6 ? 1 : span <= 12 ? 2 : 3;
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax; v += step) ticks.push(v);

  const validLowPts = points.filter((p) => p.lo !== null);
  const polyPath = validLowPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${toY(p.lo!)}`).join(' ');

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-sm font-bold text-[#14213D]">
          近 3 年语英数三科总分波动趋势（最高—最低区间）
        </span>
        <div className="flex items-center gap-3 text-[11px] text-gray-500">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E] inline-block" />
            最低分
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#14213D] bg-white inline-block" />
            最高分
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-500 bg-amber-50 inline-block" />
            仅1人样本
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-2xl h-auto overflow-visible mx-auto">
        {ticks.map((t) => {
          const y = toY(t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#F1F5F9" strokeWidth={1} />
              <text x={padL - 8} y={y + 3.5} textAnchor="end" className="fill-gray-400 text-[10px] tabular-nums">
                {t}
              </text>
            </g>
          );
        })}

        {/* User total score horizontal reference line (badge on left so it doesn't crowd newest right point) */}
        {userTotal !== null && (
          <g>
            <line
              x1={padL}
              y1={toY(userTotal)}
              x2={W - padR}
              y2={toY(userTotal)}
              stroke="#2563EB"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <rect x={padL + 2} y={toY(userTotal) - 17} width={64} height={15} rx={4} fill="#EFF6FF" />
            <text
              x={padL + 34}
              y={toY(userTotal) - 6.5}
              textAnchor="middle"
              className="fill-blue-700 text-[10px] font-semibold tabular-nums"
            >
              我的 {userTotal} 分
            </text>
          </g>
        )}

        {validLowPts.length >= 2 && (
          <path d={polyPath} fill="none" stroke="#0F766E" strokeWidth={2} strokeDasharray="3 3" opacity={0.75} />
        )}

        {points.map((p) => {
          const isSingle = p.n === 1;
          const prefInfo = prefLabel(p.pref);
          return (
            <g key={p.y}>
              <line x1={p.x} y1={padT} x2={p.x} y2={H - padB} stroke="#F8FAFC" strokeWidth={1} />

              {p.lo !== null && p.hi !== null ? (
                <>
                  {!isSingle && p.hi > p.lo && (
                    <line
                      x1={p.x}
                      y1={toY(p.hi)}
                      x2={p.x}
                      y2={toY(p.lo)}
                      stroke="#14213D"
                      strokeWidth={4}
                      strokeLinecap="round"
                      opacity={0.22}
                    />
                  )}
                  {isSingle ? (
                    <>
                      <circle cx={p.x} cy={toY(p.lo)} r={5.5} fill="#FEF3C7" stroke="#D97706" strokeWidth={2} />
                      <text
                        x={p.x + 9}
                        y={toY(p.lo) + 3.5}
                        className="fill-amber-700 text-[11px] font-semibold tabular-nums"
                      >
                        {p.lo}分
                      </text>
                    </>
                  ) : (
                    <>
                      <circle cx={p.x} cy={toY(p.hi)} r={4.5} fill="#FFFFFF" stroke="#14213D" strokeWidth={2} />
                      {p.hi !== p.lo && (
                        <text
                          x={p.x + 8}
                          y={toY(p.hi) + 3}
                          className="fill-gray-600 text-[10.5px] tabular-nums"
                        >
                          高{p.hi}
                        </text>
                      )}
                      <circle cx={p.x} cy={toY(p.lo)} r={5} fill="#0F766E" stroke="#FFFFFF" strokeWidth={1.5} />
                      <text
                        x={p.x + 8}
                        y={toY(p.lo) + 4}
                        className="fill-[#0F766E] text-[11px] font-bold tabular-nums"
                      >
                        {p.hi === p.lo ? `${p.lo}分` : `低${p.lo}`}
                      </text>
                    </>
                  )}
                </>
              ) : (
                <text x={p.x} y={padT + chartH / 2} textAnchor="middle" className="fill-gray-300 text-[11px]">
                  无录取
                </text>
              )}

              {/* X-axis year label + highlighted "最新" pill on rightmost 26/27 */}
              {p.isLatest ? (
                <g>
                  <text
                    x={p.x - 16}
                    y={H - padB + 17}
                    textAnchor="middle"
                    className="fill-[#14213D] text-[11px] font-bold tabular-nums"
                  >
                    {CHART_YR_LABEL[p.y]}
                  </text>
                  <rect x={p.x + 4} y={H - padB + 6} width={28} height={14} rx={4} fill="#0F766E" />
                  <text
                    x={p.x + 18}
                    y={H - padB + 16}
                    textAnchor="middle"
                    className="fill-white text-[9.5px] font-semibold"
                  >
                    最新
                  </text>
                </g>
              ) : (
                <text
                  x={p.x}
                  y={H - padB + 17}
                  textAnchor="middle"
                  className="fill-gray-600 text-[11px] font-semibold tabular-nums"
                >
                  {CHART_YR_LABEL[p.y]}
                </text>
              )}

              <text x={p.x} y={H - padB + 33} textAnchor="middle" className="fill-gray-500 text-[10px] tabular-nums">
                {p.n !== null ? `录${p.n}人 · ${prefInfo.short}` : '—'}
              </text>
              {p.shared && (
                <text x={p.x} y={H - padB + 46} textAnchor="middle" className="fill-amber-600 text-[9.5px]">
                  大类合并公布
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/** University-level 3-year overview — NEWEST ON THE LEFT (2026/27 最新 → 2025/26 → 2024/25) */
export const UniversityTrendChart: React.FC<{ uni: University; userTotal: number | null }> = ({
  uni,
  userTotal,
}) => {
  const stats = YEARS_DESC.map((y) => ({ y, s: uni.yearly_stats[y] }));
  const maxAdm = Math.max(1, ...stats.map((x) => x.s?.admitted ?? 0));

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="text-sm font-bold text-[#14213D] mb-3">
        全校近 3 年录取大盘（最新年份在最左）
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {stats.map(({ y, s }, idx) => {
          const pct = s ? Math.round((s.admitted / maxAdm) * 100) : 0;
          const userAboveMin = userTotal !== null && s?.min_score !== null && userTotal >= s.min_score;
          return (
            <div
              key={y}
              className={`rounded-xl border p-3 ${
                idx === 0
                  ? 'bg-teal-50/40 border-teal-200/80'
                  : 'bg-[#F8F9FB] border-gray-100'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-[#14213D] tabular-nums">
                  {y}
                  {idx === 0 && (
                    <span className="ml-1.5 px-1.5 py-0.2 rounded bg-[#0F766E] text-white text-[10px] font-medium">
                      最新
                    </span>
                  )}
                </span>
                <span className="text-xs font-bold text-[#14213D] tabular-nums">
                  {s?.admitted ?? 0} 人
                </span>
              </div>
              <div className="h-1.5 w-full bg-gray-200/80 rounded-full overflow-hidden mb-2.5">
                <div className="h-full bg-[#0F766E] rounded-full" style={{ width: `${pct}%` }} />
              </div>
              {s && s.min_score !== null ? (
                <div className="space-y-1 text-xs text-gray-600 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-gray-400">全校最低</span>
                    <span className={`font-bold ${userAboveMin ? 'text-[#0F766E]' : 'text-gray-800'}`}>
                      {s.min_score} 分
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">专业中位</span>
                    <span className="font-medium text-gray-800">{s.median_score} 分</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">有录专业</span>
                    <span>{s.programs_with_adm} 个</span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-gray-400 py-3 text-center">该年无录取记录</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
