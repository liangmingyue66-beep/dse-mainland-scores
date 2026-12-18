import React from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  Calendar,
  Info,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import { AdmissionYear, Program, University } from '../types';
import {
  YEARS_DESC,
  effectiveLowSum,
  formatGrades,
  getPrimaryTier,
  prefLabel,
  tierBadgeStyle,
} from '../utils/scoring';
import { ProgramTrendChart } from './TrendChart';

interface ProgramPageProps {
  university: University;
  program: Program;
  selectedYear: AdmissionYear;
  userTotal: number | null;
  onBackToUniversity: () => void;
  onBackToHome: () => void;
}

export const ProgramPage: React.FC<ProgramPageProps> = ({
  university,
  program,
  selectedYear,
  userTotal,
  onBackToUniversity,
  onBackToHome,
}) => {
  const primaryTier = getPrimaryTier(university.tiers);

  return (
    <div className="space-y-4">
      {/* Sticky Breadcrumb & Back Bar — Always shows WHICH program the user is viewing */}
      <div className="sticky top-0 z-20 bg-[#F6F7F9]/95 backdrop-blur-xs py-2.5 border-b border-gray-200/70 -mx-4 px-4 sm:-mx-6 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBackToUniversity}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-[#14213D] hover:bg-gray-50 shadow-2xs shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回 {university.name_sc}
          </button>

          <nav className="flex items-center gap-1.5 text-xs text-gray-400 min-w-0 truncate">
            <button onClick={onBackToHome} className="hover:text-gray-700 hidden sm:inline shrink-0">
              院校列表
            </button>
            <span className="hidden sm:inline">/</span>
            <button onClick={onBackToUniversity} className="hover:text-gray-700 shrink-0">
              {university.name_sc}
            </button>
            <span>/</span>
            <span className="font-bold text-[#0F766E] truncate">{program.major}</span>
          </nav>
        </div>

        {userTotal !== null && (
          <div className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
            我的三科总分：{userTotal} 分
          </div>
        )}
      </div>

      {/* Prominent "Currently Viewing Program" Hero Card */}
      <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-2">
          <span className="inline-flex items-center gap-1 font-semibold text-[#14213D] bg-[#14213D]/5 px-2.5 py-1 rounded-lg">
            <GraduationCap className="w-3.5 h-3.5 text-[#0F766E]" />
            当前查看专业
          </span>
          <span className="font-semibold text-gray-800">{university.name_sc}</span>
          <span
            className={`px-1.5 py-0.5 text-[11px] font-medium rounded border ${tierBadgeStyle(
              primaryTier
            )}`}
          >
            {primaryTier}
          </span>
          <span className="inline-flex items-center gap-0.5 text-gray-400">
            <MapPin className="w-3 h-3" />
            {university.province}
          </span>
          {program.dept && (
            <>
              <span className="text-gray-300">·</span>
              <span className="text-gray-600">{program.dept}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
            {program.major}
          </h2>
          {program.coop && (
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-medium">
              中外合作办学课程
            </span>
          )}
          {program.arts && (
            <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-xs font-medium">
              体艺类
            </span>
          )}
          {!program.active_2027 && (
            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 border border-gray-200 text-xs">
              2027/28 指南未列此名（可能停招或更名）
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-100 text-xs">
          <div>
            <div className="text-gray-400 text-[11px]">主要授课语言</div>
            <div className="font-semibold text-gray-800 mt-0.5">{program.lang || '未标注'}</div>
          </div>
          <div>
            <div className="text-gray-400 text-[11px]">27/28 计划人数</div>
            <div className="font-semibold text-gray-800 mt-0.5 tabular-nums">
              {program.plan || '见简章'}
            </div>
          </div>
          <div>
            <div className="text-gray-400 text-[11px]">入学面试</div>
            <div className="font-semibold text-gray-800 mt-0.5">{program.interview || '无'}</div>
          </div>
          <div>
            <div className="text-gray-400 text-[11px]">术科考试</div>
            <div className="font-semibold text-gray-800 mt-0.5">{program.art_exam || '不适用'}</div>
          </div>
        </div>
      </section>

      {/* Prominent Elective & Extra Subject Requirement Alert Box */}
      {(program.extra_req || university.general_elective_req || university.general_req) && (
        <section className="bg-amber-50/85 border border-amber-200/90 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            选修科目与一般入学门槛提醒（请结合自身选修科核对）
          </div>
          {program.extra_req && (
            <div className="text-xs text-amber-950 bg-white/85 rounded-xl px-3.5 py-2.5 border border-amber-200/60">
              <span className="font-semibold text-amber-800">本专业额外科目要求：</span>
              {program.extra_req}
            </div>
          )}
          {university.general_elective_req && (
            <div className="text-xs text-amber-950 bg-white/85 rounded-xl px-3.5 py-2.5 border border-amber-200/60">
              <span className="font-semibold text-amber-800">全校选修科要求：</span>
              {university.general_elective_req}
            </div>
          )}
          {university.general_req && (
            <div className="text-xs text-amber-900/85 leading-relaxed">
              <span className="font-medium">2027/28 全校一般入学要求（语/英/数/公民/选修）：</span>
              {university.general_req}
            </div>
          )}
        </section>
      )}

      {/* Range / Dumbbell Trend Chart (Newest Year on Left) */}
      <ProgramTrendChart prog={program} userTotal={userTotal} />

      {/* Complete 3-Year Detailed Score Table */}
      <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#14213D] inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#0F766E]" />
            近 3 年官方录取成绩明细（语 / 英 / 数）
          </span>
          <span className="text-[11px] text-gray-400">总分按 5**=7, 5*=6, 5=5… 换算</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8F9FB] text-gray-500 border-b border-gray-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">录取学年</th>
                <th className="py-2.5 px-3 font-semibold">人数</th>
                <th className="py-2.5 px-3 font-semibold">最低（语 / 英 / 数）</th>
                <th className="py-2.5 px-3 font-semibold">最高（语 / 英 / 数）</th>
                <th className="py-2.5 px-3 font-semibold">最低志愿</th>
                <th className="py-2.5 px-4 font-semibold">官方出处</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 tabular-nums">
              {YEARS_DESC.map((yr, idx) => {
                const r = program.years[yr];
                const pInfo = prefLabel(r?.min_pref ?? null);
                const effLo = effectiveLowSum(r);
                const diff = userTotal !== null && effLo !== null ? userTotal - effLo : null;
                return (
                  <tr key={yr} className={yr === selectedYear ? 'bg-teal-50/35' : ''}>
                    <td className="py-3 px-4 font-bold text-gray-800 whitespace-nowrap">
                      {yr}
                      {idx === 0 && (
                        <span className="ml-1.5 px-1.5 py-0.2 rounded bg-[#0F766E] text-white text-[10px] font-medium">
                          最新
                        </span>
                      )}
                    </td>
                    {!r ? (
                      <td colSpan={5} className="py-3 px-3 text-gray-400">
                        该学年指南未列出同名专业
                      </td>
                    ) : r.admitted === null ? (
                      <>
                        <td colSpan={4} className="py-3 px-3 text-gray-400">
                          {r.note || '当年无录取（--）'}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-gray-400 whitespace-nowrap">
                          {r.hb}指南 P.{r.pg}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-3 font-semibold text-gray-900 whitespace-nowrap">
                          {r.admitted} 人
                          {r.shared && (
                            <span className="block text-[10px] font-normal text-amber-700">
                              大类合并公布
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {r.lo ? (
                            <>
                              <span className="font-bold text-[#0F766E] text-[13px]">
                                {formatGrades(r.lo)}
                              </span>
                              <span className="ml-1 text-gray-600 font-semibold">({r.lo_sum}分)</span>
                            </>
                          ) : (
                            <span className="text-amber-700 font-medium">
                              仅录1人（{formatGrades(r.hi)} · {r.hi_sum}分）
                            </span>
                          )}
                          {diff !== null && (
                            <span
                              className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                diff > 0
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : diff === 0
                                  ? 'bg-teal-50 text-teal-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {diff > 0 ? `+${diff}` : diff === 0 ? '持平' : diff}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="font-medium text-gray-800">{formatGrades(r.hi)}</span>
                          {r.hi_sum !== null && (
                            <span className="ml-1 text-[11px] text-gray-400">({r.hi_sum}分)</span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              pInfo.tone === 'hot'
                                ? 'bg-rose-50 text-rose-700'
                                : pInfo.tone === 'mid'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {pInfo.text}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-gray-500 whitespace-nowrap">
                          {r.hb}指南 P.{r.pg}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {Object.values(program.years).some((y) => y?.note) && (
          <div className="px-4 sm:px-5 py-2.5 bg-gray-50 border-t border-gray-100 text-[11px] text-gray-500 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
            <span>
              备注：
              {YEARS_DESC.filter((y) => program.years[y]?.note)
                .map((y) => `${y}: ${program.years[y]?.note}`)
                .join('；')}
            </span>
          </div>
        )}
      </section>
    </div>
  );
};
