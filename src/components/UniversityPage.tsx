import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  AlertTriangle,
  MapPin,
  Search,
  ChevronRight,
  ArrowUpDown,
  Star,
} from 'lucide-react';
import { AdmissionYear, Program, University } from '../types';
import {
  effectiveLowGrades,
  effectiveLowSum,
  formatGrades,
  getPrimaryTier,
  prefLabel,
  resolveDisplayRecord,
  tierBadgeStyle,
} from '../utils/scoring';
import { UniversityTrendChart } from './TrendChart';

interface UniversityPageProps {
  university: University;
  allUniPrograms: Program[];
  selectedYear: AdmissionYear;
  userTotal: number | null;
  isFavorite: boolean;
  onToggleFavorite: (uniName: string) => void;
  onBack: () => void;
  onSelectProgram: (prog: Program) => void;
}

type UniSortKey = 'closest' | 'score_desc' | 'score_asc' | 'admitted_desc' | 'pref_asc';

export const UniversityPage: React.FC<UniversityPageProps> = ({
  university,
  allUniPrograms,
  selectedYear,
  userTotal,
  isFavorite,
  onToggleFavorite,
  onBack,
  onSelectProgram,
}) => {
  const [localQuery, setLocalQuery] = useState('');
  const [sortBy, setSortBy] = useState<UniSortKey>(userTotal !== null ? 'closest' : 'score_desc');

  // If user entered/cleared score, keep default sort smart
  useEffect(() => {
    setSortBy(userTotal !== null ? 'closest' : 'score_desc');
  }, [userTotal, university.no]);

  const primaryTier = getPrimaryTier(university.tiers);

  const displayedPrograms = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    const list = allUniPrograms
      .filter((p) => {
        if (!q) return true;
        return `${p.major} ${p.dept} ${p.extra_req}`.toLowerCase().includes(q);
      })
      .map((prog) => {
        const disp = resolveDisplayRecord(prog, selectedYear);
        const effLo = effectiveLowSum(disp.rec);
        return { prog, disp, effLo };
      });

    list.sort((a, b) => {
      if (sortBy === 'closest' && userTotal !== null) {
        // Programs with admission data always come before those with no score data
        if (a.effLo === null && b.effLo === null) return a.prog.id - b.prog.id;
        if (a.effLo === null) return 1;
        if (b.effLo === null) return -1;
        const da = Math.abs(userTotal - a.effLo);
        const db = Math.abs(userTotal - b.effLo);
        if (da !== db) return da - db;
        // At equal distance, prefer attainable (userTotal >= effLo) slightly ahead of above-user score
        const aOk = userTotal >= a.effLo ? 0 : 1;
        const bOk = userTotal >= b.effLo ? 0 : 1;
        if (aOk !== bOk) return aOk - bOk;
        return (b.disp.rec?.admitted ?? 0) - (a.disp.rec?.admitted ?? 0);
      }
      if (sortBy === 'score_desc') {
        const av = a.effLo ?? -1;
        const bv = b.effLo ?? -1;
        if (bv !== av) return bv - av;
        return (b.disp.rec?.admitted ?? 0) - (a.disp.rec?.admitted ?? 0);
      }
      if (sortBy === 'score_asc') {
        const av = a.effLo ?? 999;
        const bv = b.effLo ?? 999;
        if (av !== bv) return av - bv;
        return a.prog.id - b.prog.id;
      }
      if (sortBy === 'admitted_desc') {
        return (b.disp.rec?.admitted ?? -1) - (a.disp.rec?.admitted ?? -1);
      }
      return (a.disp.rec?.min_pref ?? 99) - (b.disp.rec?.min_pref ?? 99);
    });
    return list;
  }, [allUniPrograms, localQuery, selectedYear, sortBy, userTotal]);

  return (
    <div className="space-y-4">
      {/* Sticky Breadcrumb / Back Navigation Bar */}
      <div className="sticky top-0 z-20 bg-[#F6F7F9]/95 backdrop-blur-xs py-2.5 border-b border-gray-200/70 -mx-4 px-4 sm:-mx-6 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-[#14213D] hover:bg-gray-50 shadow-2xs shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回院校列表
          </button>
          <nav className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400 truncate">
            <button onClick={onBack} className="hover:text-gray-700">
              院校列表
            </button>
            <span>/</span>
            <span className="font-semibold text-[#14213D] truncate">{university.name_sc}</span>
          </nav>
        </div>

        {userTotal !== null && (
          <div className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
            我的三科总分：{userTotal} 分
          </div>
        )}
      </div>

      {/* University Profile & Requirements Card */}
      <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-[#14213D]">{university.name_sc}</h2>
              <span
                className={`px-2 py-0.5 text-xs font-semibold rounded-md border ${tierBadgeStyle(
                  primaryTier
                )}`}
              >
                {primaryTier}
              </span>
              {university.is_gba && (
                <span className="px-2 py-0.5 text-xs font-medium rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                  大湾区
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-1.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                {university.province}
              </span>
              {university.tuition && <span>参考学费：{university.tuition}</span>}
              <span>2027/28 指南 P.{university.handbook_page}</span>
            </div>
          </div>

          <button
            onClick={() => onToggleFavorite(university.name_sc)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 self-start ${
              isFavorite
                ? 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100/70'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
            }`}
          >
            <Star
              className={`w-4 h-4 ${
                isFavorite ? 'fill-amber-400 text-amber-500' : 'text-gray-400'
              }`}
            />
            {isFavorite ? '已收藏院校' : '收藏院校'}
          </button>
        </div>

        {/* School-level General Requirements & Elective Requirements */}
        {(university.general_req || university.general_elective_req) && (
          <div className="rounded-xl bg-amber-50/75 border border-amber-200/80 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              全校一般入学要求与选修科门槛（2027/28 指南）
            </div>
            {university.general_elective_req && (
              <div className="text-xs text-amber-950 bg-white/85 rounded-lg px-3 py-2 border border-amber-200/60">
                <span className="font-semibold text-amber-800">全校选修科要求：</span>
                {university.general_elective_req}
              </div>
            )}
            {university.general_req && (
              <div className="text-xs text-amber-900/85 leading-relaxed flex items-start gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                <span>
                  <span className="font-medium">一般入学要求（语/英/数/公民/选修）：</span>
                  {university.general_req}
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ALL Programs inside this University */}
      <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#14213D]">
              全部招生专业（{allUniPrograms.length} 个）
            </h3>
            {userTotal !== null && sortBy === 'closest' && (
              <span className="text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200/70 px-2 py-0.5 rounded-md">
                已按与你的 {userTotal} 分从最贴合到分差最大排序
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="在本校专业内搜索…"
                className="w-full sm:w-48 pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="inline-flex items-center gap-1 bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as UniSortKey)}
                className="bg-transparent text-gray-700 font-medium focus:outline-none"
              >
                {userTotal !== null && <option value="closest">按分数最贴合→差最多</option>}
                <option value="score_desc">最低分：高→低</option>
                <option value="score_asc">最低分：低→高</option>
                <option value="admitted_desc">录取人数：多→少</option>
                <option value="pref_asc">最低志愿：热→冷</option>
              </select>
            </div>
          </div>
        </div>

        {displayedPrograms.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-400">
            没有匹配的专业，请清空搜索词试试。
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-gray-200 text-[11px] font-semibold text-gray-500">
                  <th className="py-2.5 px-4">专业与额外科目要求</th>
                  <th className="py-2.5 px-3 w-[205px]">{selectedYear} 最低 / 最高（语/英/数）</th>
                  <th className="py-2.5 px-3 w-[95px]">录取人数</th>
                  <th className="py-2.5 px-3 w-[105px]">最低志愿</th>
                  <th className="py-2.5 px-4 w-[148px] text-right">近三年详情</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {displayedPrograms.map(({ prog, disp, effLo }) => {
                  const rec = disp.rec;
                  const loGrades = effectiveLowGrades(rec);
                  const pInfo = prefLabel(rec?.min_pref ?? null);
                  const diff = userTotal !== null && effLo !== null ? userTotal - effLo : null;

                  return (
                    <tr
                      key={prog.id}
                      onClick={() => onSelectProgram(prog)}
                      className="hover:bg-[#F8FAFC] cursor-pointer transition-colors group"
                    >
                      {/* Program & extra requirement */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-gray-900 text-[13px] group-hover:text-[#0F766E] transition-colors">
                            {prog.major}
                          </span>
                          {prog.coop && (
                            <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px]">
                              中外合作
                            </span>
                          )}
                          {prog.arts && (
                            <span className="px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px]">
                              体艺
                            </span>
                          )}
                          {prog.lang.includes('英') && (
                            <span className="px-1.5 py-0.2 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px]">
                              {prog.lang}
                            </span>
                          )}
                        </div>
                        {prog.dept && (
                          <div className="text-[11px] text-gray-400 mt-0.5">{prog.dept}</div>
                        )}
                        {prog.extra_req && (
                          <div className="mt-1.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px]">
                              <span className="font-semibold mr-1 whitespace-nowrap shrink-0">额外要求：</span>
                              <span className="line-clamp-1">{prog.extra_req}</span>
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Scores & diff */}
                      <td className="py-3.5 px-3 align-top tabular-nums">
                        {rec && effLo !== null ? (
                          <div className={disp.isFallback ? 'opacity-75' : ''}>
                            {disp.isFallback && (
                              <div className="text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200/70 rounded px-1.5 py-0.5 inline-block mb-1">
                                {selectedYear}无录取 · 改看 {disp.year}
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] text-gray-400">
                                {rec.admitted === 1 ? '唯一' : '最低'}
                              </span>
                              <span className="font-bold text-[#0F766E] text-[13px]">
                                {formatGrades(loGrades)}
                              </span>
                              <span className="font-bold text-gray-800">({effLo}分)</span>
                              {diff !== null && (
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                    diff > 0
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : diff === 0
                                      ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  {diff > 0 ? `+${diff}` : diff === 0 ? '持平' : diff}
                                </span>
                              )}
                            </div>
                            {rec.admitted !== 1 && rec.hi && (
                              <div className="text-[11px] text-gray-500 mt-0.5">
                                最高 {formatGrades(rec.hi)} ({rec.hi_sum}分)
                              </div>
                            )}
                            {rec.shared && (
                              <div className="text-[10px] text-amber-700 mt-0.5">
                                ※ 按大类合并公布成绩
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">{disp.selectedNote || '近 3 年无录取'}</span>
                        )}
                      </td>

                      {/* Admitted headcount (separate column) */}
                      <td className="py-3.5 px-3 align-top tabular-nums whitespace-nowrap">
                        {rec && rec.admitted !== null ? (
                          <div>
                            <div className="font-semibold text-gray-800">录 {rec.admitted} 人</div>
                            {rec.admitted === 1 && (
                              <div className="text-[10px] text-amber-600 mt-0.5">仅1人样本</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>

                      {/* Min Preference (separate dedicated column!) */}
                      <td className="py-3.5 px-3 align-top whitespace-nowrap">
                        {rec && rec.min_pref !== null ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                              pInfo.tone === 'hot'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                : pInfo.tone === 'mid'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {pInfo.text}
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>

                      {/* Explicit "点击查看近三年详情" action on far right */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0F766E] group-hover:text-[#14213D] transition-colors">
                          点击查看近三年详情
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* University 3-Year Overview moved to bottom */}
      <UniversityTrendChart uni={university} userTotal={userTotal} />
    </div>
  );
};
