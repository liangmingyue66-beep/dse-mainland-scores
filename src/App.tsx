import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  MapPin,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
  ArrowUpDown,
  Sparkles,
  Star,
} from 'lucide-react';
import { AdmissionYear, DseDataset, Program, University } from './types';
import {
  ALL_TIERS,
  DSE_GRADES,
  YEARS_DESC,
  effectiveLowSum,
  getPrimaryTier,
  gradeToPoints,
  resolveDisplayRecord,
  tierBadgeStyle,
} from './utils/scoring';
import { UniversityPage } from './components/UniversityPage';
import { ProgramPage } from './components/ProgramPage';

type ScoreFilterMode = 'all' | 'ge' | 'near2';
type SortKey = 'score_desc' | 'score_asc' | 'admitted_desc' | 'univ_no';

const FAVORITES_STORAGE_KEY = 'dse_favorite_universities_v1';

function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

type RouteState =
  | { level: 'home' }
  | { level: 'university'; uniNo: number }
  | { level: 'program'; uniNo: number; progId: number };

function parseHashRoute(): RouteState {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { level: 'home' };
  const mProg = raw.match(/^u\/(\d+)\/p\/(\d+)$/);
  if (mProg) {
    return { level: 'program', uniNo: Number(mProg[1]), progId: Number(mProg[2]) };
  }
  const mUni = raw.match(/^u\/(\d+)$/);
  if (mUni) {
    return { level: 'university', uniNo: Number(mUni[1]) };
  }
  return { level: 'home' };
}

export default function App() {
  const [data, setData] = useState<DseDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 3-Level hierarchical navigation synced with real browser history (supports mobile swipe-back & back button)
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute());
  const homeScrollRef = useRef(0);
  const uniScrollRef = useRef(0);

  // User DSE Core 3 score inputs
  const [chiGrade, setChiGrade] = useState<string>('');
  const [engGrade, setEngGrade] = useState<string>('');
  const [mathGrade, setMathGrade] = useState<string>('');
  const [scoreMode, setScoreMode] = useState<ScoreFilterMode>('all');

  // Filters (Region: Province + GBA only, NO city; Tiers: exclusive highest tier)
  const [selectedYear, setSelectedYear] = useState<AdmissionYear>('2026/27');
  const [query, setQuery] = useState('');
  const [selectedTiers, setSelectedTiers] = useState<string[]>([]);
  const [onlyGba, setOnlyGba] = useState(false);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | 'zh' | 'en'>('all');
  const [artsFilter, setArtsFilter] = useState<'all' | 'normal' | 'arts'>('all');
  const [onlyWithAdmissions, setOnlyWithAdmissions] = useState(true);
  const [onlyActive2027, setOnlyActive2027] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('score_desc');

  // Favorite universities (persisted in browser localStorage)
  const [favoriteNames, setFavoriteNames] = useState<string[]>(() => loadFavorites());
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const favoriteSet = useMemo(() => new Set(favoriteNames), [favoriteNames]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteNames));
    } catch {
      // ignore storage errors in private mode
    }
  }, [favoriteNames]);

  const toggleFavorite = (uniName: string) => {
    setFavoriteNames((prev) =>
      prev.includes(uniName) ? prev.filter((n) => n !== uniName) : [...prev, uniName]
    );
  };

  const openFavoritesView = () => {
    const next = route.level === 'home' ? !onlyFavorites : true;
    setOnlyFavorites(next);
    if (route.level !== 'home') {
      window.history.pushState({ level: 'home' }, '', '#/');
      setRoute({ level: 'home' });
      window.scrollTo(0, 0);
    }
  };

  // Sync browser back / forward (including mobile swipe-back)
  useEffect(() => {
    const sync = () => {
      const next = parseHashRoute();
      setRoute(next);
      requestAnimationFrame(() => {
        if (next.level === 'home') window.scrollTo(0, homeScrollRef.current);
        else if (next.level === 'university') window.scrollTo(0, uniScrollRef.current);
        else window.scrollTo(0, 0);
      });
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const navigateToUniversity = (uniNo: number) => {
    homeScrollRef.current = window.scrollY;
    uniScrollRef.current = 0;
    const hash = `#/u/${uniNo}`;
    window.history.pushState({ level: 'university', uniNo }, '', hash);
    setRoute({ level: 'university', uniNo });
    window.scrollTo(0, 0);
  };

  const navigateToProgram = (uniNo: number, progId: number) => {
    uniScrollRef.current = window.scrollY;
    const hash = `#/u/${uniNo}/p/${progId}`;
    window.history.pushState({ level: 'program', uniNo, progId }, '', hash);
    setRoute({ level: 'program', uniNo, progId });
    window.scrollTo(0, 0);
  };

  const navigateBackToUniversity = (uniNo: number) => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.history.replaceState({ level: 'university', uniNo }, '', `#/u/${uniNo}`);
      setRoute({ level: 'university', uniNo });
    }
  };

  const navigateBackToHome = () => {
    if (route.level === 'university' && window.history.length > 1) {
      window.history.back();
    } else {
      window.history.pushState({ level: 'home' }, '', '#/');
      setRoute({ level: 'home' });
      requestAnimationFrame(() => window.scrollTo(0, homeScrollRef.current));
    }
  };

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/dse_data.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: DseDataset) => {
        setData(json);
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e));
        setLoading(false);
      });
  }, []);

  const userTotal = useMemo(() => {
    const c = gradeToPoints(chiGrade);
    const e = gradeToPoints(engGrade);
    const m = gradeToPoints(mathGrade);
    if (c === null || e === null || m === null) return null;
    return c + e + m;
  }, [chiGrade, engGrade, mathGrade]);

  const provinces = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.universities.map((u) => u.province)));
  }, [data]);

  const tierCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!data) return counts;
    for (const u of data.universities) {
      const pt = getPrimaryTier(u.tiers);
      counts[pt] = (counts[pt] ?? 0) + 1;
    }
    return counts;
  }, [data]);

  const toggleTier = (tier: string) => {
    setSelectedTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier]
    );
  };

  const resetAll = () => {
    setChiGrade('');
    setEngGrade('');
    setMathGrade('');
    setScoreMode('all');
    setQuery('');
    setSelectedTiers([]);
    setOnlyGba(false);
    setSelectedProvince('');
    setLangFilter('all');
    setArtsFilter('all');
    setOnlyWithAdmissions(true);
    setOnlyActive2027(true);
    setOnlyFavorites(false);
  };

  const hasActiveProgramFilter = Boolean(
    query.trim() ||
      langFilter !== 'all' ||
      artsFilter !== 'all' ||
      (userTotal !== null && scoreMode !== 'all') ||
      onlyWithAdmissions ||
      onlyActive2027
  );

  // Filter programs first (with EXCLUSIVE highest-tier check!)
  const filteredPrograms = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const res: Array<{
      prog: Program;
      uni: University;
      disp: ReturnType<typeof resolveDisplayRecord>;
      effLo: number | null;
    }> = [];

    for (const prog of data.programs) {
      const uni = data.universities[prog.u];
      const primaryTier = getPrimaryTier(uni.tiers);

      if (onlyActive2027 && !prog.active_2027) continue;
      if (onlyGba && !uni.is_gba) continue;
      if (selectedProvince && uni.province !== selectedProvince) continue;
      // EXCLUSIVE tier matching: selecting only "211" matches ONLY universities whose primaryTier === "211" (excludes 985)
      if (selectedTiers.length > 0 && !selectedTiers.includes(primaryTier)) continue;

      if (langFilter === 'en' && !prog.lang.includes('英')) continue;
      if (langFilter === 'zh' && prog.lang === '英') continue;
      if (artsFilter === 'normal' && prog.arts) continue;
      if (artsFilter === 'arts' && !prog.arts) continue;

      if (q) {
        const hay = `${uni.name_sc} ${uni.province} ${prog.dept} ${prog.major} ${prog.extra_req}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      const disp = resolveDisplayRecord(prog, selectedYear);
      const effLo = effectiveLowSum(disp.rec);

      if (onlyWithAdmissions && effLo === null) continue;

      if (userTotal !== null && scoreMode !== 'all') {
        if (effLo === null) continue;
        if (scoreMode === 'ge' && userTotal < effLo) continue;
        if (scoreMode === 'near2' && userTotal < effLo - 2) continue;
      }

      res.push({ prog, uni, disp, effLo });
    }
    return res;
  }, [
    data,
    onlyActive2027,
    onlyGba,
    selectedProvince,
    selectedTiers,
    langFilter,
    artsFilter,
    query,
    selectedYear,
    onlyWithAdmissions,
    userTotal,
    scoreMode,
  ]);

  const matchedProgramIdSet = useMemo(() => {
    return new Set(filteredPrograms.map((x) => x.prog.id));
  }, [filteredPrograms]);

  // Primary View: Group & Display by University!
  // When "我的收藏" mode is active, display ALL favorited universities directly (even if other filters were set earlier)
  const groupedUniversities = useMemo(() => {
    if (!data) return [];

    if (onlyFavorites) {
      const list = data.universities
        .map((uni, uid) => ({ uni, uid }))
        .filter(({ uni }) => favoriteSet.has(uni.name_sc))
        .map(({ uni, uid }) => {
          const uniProgs = data.programs.filter((p) => p.u === uid && p.active_2027);
          let minMatchedScore: number | null = null;
          let maxMatchedScore: number | null = null;
          const sampleMajors: string[] = [];
          for (const p of uniProgs) {
            const disp = resolveDisplayRecord(p, selectedYear);
            const effLo = effectiveLowSum(disp.rec);
            if (effLo !== null) {
              minMatchedScore = minMatchedScore === null ? effLo : Math.min(minMatchedScore, effLo);
              maxMatchedScore = maxMatchedScore === null ? effLo : Math.max(maxMatchedScore, effLo);
            }
            if (sampleMajors.length < 4 && !sampleMajors.includes(p.major)) {
              sampleMajors.push(p.major);
            }
          }
          return {
            uni,
            matchedCount: uniProgs.length,
            minMatchedScore,
            maxMatchedScore,
            sampleMajors,
          };
        });

      list.sort((a, b) => {
        if (sortBy === 'score_desc') return (b.minMatchedScore ?? -1) - (a.minMatchedScore ?? -1);
        if (sortBy === 'score_asc') return (a.minMatchedScore ?? 999) - (b.minMatchedScore ?? 999);
        return a.uni.no - b.uni.no;
      });
      return list;
    }

    const map = new Map<
      number,
      {
        uni: University;
        matchedCount: number;
        minMatchedScore: number | null;
        maxMatchedScore: number | null;
        sampleMajors: string[];
      }
    >();
    for (const item of filteredPrograms) {
      const uid = item.prog.u;
      let entry = map.get(uid);
      if (!entry) {
        entry = {
          uni: item.uni,
          matchedCount: 0,
          minMatchedScore: null,
          maxMatchedScore: null,
          sampleMajors: [],
        };
        map.set(uid, entry);
      }
      entry.matchedCount += 1;
      if (item.effLo !== null) {
        entry.minMatchedScore =
          entry.minMatchedScore === null ? item.effLo : Math.min(entry.minMatchedScore, item.effLo);
        entry.maxMatchedScore =
          entry.maxMatchedScore === null ? item.effLo : Math.max(entry.maxMatchedScore, item.effLo);
      }
      if (entry.sampleMajors.length < 4 && !entry.sampleMajors.includes(item.prog.major)) {
        entry.sampleMajors.push(item.prog.major);
      }
    }
    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (sortBy === 'score_desc') {
        const av = a.minMatchedScore ?? -1;
        const bv = b.minMatchedScore ?? -1;
        if (bv !== av) return bv - av;
        return (
          (b.uni.yearly_stats[selectedYear]?.admitted ?? 0) -
          (a.uni.yearly_stats[selectedYear]?.admitted ?? 0)
        );
      }
      if (sortBy === 'score_asc') {
        const av = a.minMatchedScore ?? 999;
        const bv = b.minMatchedScore ?? 999;
        if (av !== bv) return av - bv;
        return a.uni.no - b.uni.no;
      }
      if (sortBy === 'admitted_desc') {
        return (
          (b.uni.yearly_stats[selectedYear]?.admitted ?? 0) -
          (a.uni.yearly_stats[selectedYear]?.admitted ?? 0)
        );
      }
      return a.uni.no - b.uni.no;
    });
    return list;
  }, [data, filteredPrograms, sortBy, selectedYear, onlyFavorites, favoriteSet]);

  // Resolve current Level 2 / Level 3 entities
  const currentUni = useMemo(() => {
    if (!data || route.level === 'home') return null;
    return data.universities.find((u) => u.no === route.uniNo) ?? null;
  }, [data, route]);

  const currentUniAllPrograms = useMemo(() => {
    if (!data || !currentUni) return [];
    const uid = data.universities.findIndex((u) => u.no === currentUni.no);
    return data.programs.filter((p) => p.u === uid);
  }, [data, currentUni]);

  const currentUniMatchedIds = useMemo(() => {
    const set = new Set<number>();
    for (const p of currentUniAllPrograms) {
      if (matchedProgramIdSet.has(p.id)) set.add(p.id);
    }
    return set;
  }, [currentUniAllPrograms, matchedProgramIdSet]);

  const currentProg = useMemo(() => {
    if (!data || route.level !== 'program') return null;
    return data.programs.find((p) => p.id === route.progId) ?? null;
  }, [data, route]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#14213D] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-500">正在加载近 3 年官方录取数据…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white border border-rose-200 rounded-xl p-6 max-w-md text-center">
          <p className="text-rose-700 font-semibold">数据加载失败</p>
          <p className="text-xs text-gray-500 mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="bg-[#14213D] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <button onClick={navigateBackToHome} className="text-left group">
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight group-hover:text-teal-200 transition-colors">
                DSE 内地升学历年分数线查询
              </h1>
              <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30">
                文凭试收生计划
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              整合香港教育局近 3 年官方《指南》（2026/27 – 2024/25 录取成绩），覆盖全部 {data.universities.length} 所参与高校
            </p>
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={openFavoritesView}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                onlyFavorites && route.level === 'home'
                  ? 'bg-amber-400 text-[#14213D] border-amber-300'
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  onlyFavorites && route.level === 'home'
                    ? 'fill-[#14213D] text-[#14213D]'
                    : favoriteNames.length > 0
                    ? 'fill-amber-300 text-amber-300'
                    : 'text-slate-300'
                }`}
              />
              <span>我的收藏</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10.5px] tabular-nums ${
                  onlyFavorites && route.level === 'home'
                    ? 'bg-[#14213D]/15 text-[#14213D]'
                    : 'bg-white/15 text-amber-200'
                }`}
              >
                {favoriteNames.length}
              </span>
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-200 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>479 页矢量表框核验 · 0 错行 · 0 漏数</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content — 3-Level Hierarchical Pages */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {route.level === 'program' && currentUni && currentProg ? (
          <ProgramPage
            university={currentUni}
            program={currentProg}
            selectedYear={selectedYear}
            userTotal={userTotal}
            onBackToUniversity={() => navigateBackToUniversity(currentUni.no)}
            onBackToHome={navigateBackToHome}
          />
        ) : route.level === 'university' && currentUni ? (
          <UniversityPage
            university={currentUni}
            allUniPrograms={currentUniAllPrograms}
            selectedYear={selectedYear}
            userTotal={userTotal}
            isFavorite={favoriteSet.has(currentUni.name_sc)}
            onToggleFavorite={toggleFavorite}
            onBack={navigateBackToHome}
            onSelectProgram={(p) => navigateToProgram(currentUni.no, p.id)}
          />
        ) : (
          /* LEVEL 1: Home — Score Input + Filters + University Grid */
          <div className="space-y-4">
            {/* Score Input & Filter Card */}
            <section className="bg-white rounded-2xl border border-gray-200/90 shadow-xs p-4 sm:p-5">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2.5">
                    <span className="text-sm font-bold text-[#14213D]">输入 DSE 三门核心科成绩</span>
                    <span className="text-[11px] text-gray-400">
                      （官方指南仅公布语/英/数成绩；选修科门槛将在学校与专业详情页标注）
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2.5">
                    {[
                      { label: '语文', val: chiGrade, set: setChiGrade },
                      { label: '英语', val: engGrade, set: setEngGrade },
                      { label: '数学', val: mathGrade, set: setMathGrade },
                    ].map((s) => (
                      <label
                        key={s.label}
                        className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 bg-[#F8F9FB] border border-gray-200 rounded-xl px-3 py-2"
                      >
                        <span className="text-xs font-medium text-gray-600 whitespace-nowrap">
                          {s.label}
                        </span>
                        <select
                          value={s.val}
                          onChange={(e) => s.set(e.target.value)}
                          className="bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-sm font-bold text-[#14213D] focus:outline-none focus:border-[#0F766E] tabular-nums"
                        >
                          <option value="">不限</option>
                          {DSE_GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g}（{gradeToPoints(g)}分）
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}

                    <div className="col-span-3 sm:col-span-1 flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#14213D]/[0.04] border border-[#14213D]/10">
                      <div>
                        <div className="text-[11px] text-gray-500">三科换算总分</div>
                        <div className="text-base font-bold text-[#14213D] tabular-nums">
                          {userTotal !== null ? (
                            <>
                              {userTotal}{' '}
                              <span className="text-xs font-normal text-gray-400">/ 21分</span>
                            </>
                          ) : (
                            <span className="text-xs font-normal text-gray-400">
                              填满三科自动计算
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Score Filter Mode */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs">
                    {[
                      { id: 'all', label: '显示全部并标分差' },
                      { id: 'ge', label: '仅看 ≥ 往年最低分' },
                      { id: 'near2', label: '含差 2 分以内' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        disabled={userTotal === null && opt.id !== 'all'}
                        onClick={() => setScoreMode(opt.id as ScoreFilterMode)}
                        className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                          scoreMode === opt.id
                            ? 'bg-white text-[#14213D] shadow-xs font-semibold'
                            : 'text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 my-4" />

              {/* Multi-dimensional Filters */}
              <div className="space-y-3">
                {/* Search + Province/GBA + Reference Year */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-5 relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="搜索院校、专业或大类（如：中山、人工智能、临床医学）"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#0F766E]"
                    />
                  </div>

                  {/* Region: ONLY GBA Quick Toggle + Province Dropdown (NO City) */}
                  <div className="md:col-span-4 flex items-center gap-2">
                    <button
                      onClick={() => {
                        setOnlyGba((v) => !v);
                        setSelectedProvince('');
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                        onlyGba
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-teal-50/70 text-[#0F766E] border-teal-200 hover:bg-teal-50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      粤港澳大湾区
                    </button>

                    <select
                      value={selectedProvince}
                      onChange={(e) => {
                        setSelectedProvince(e.target.value);
                        if (e.target.value) setOnlyGba(false);
                      }}
                      className="flex-1 py-2 px-3 text-xs rounded-xl border border-gray-200 bg-white text-gray-700 focus:outline-none focus:border-[#0F766E]"
                    >
                      <option value="">全部省 / 直辖市</option>
                      {provinces.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Reference Year + Reset */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-1.5 bg-[#F8F9FB] border border-gray-200 rounded-xl px-2.5 py-1.5">
                      <span className="text-[11px] text-gray-500 whitespace-nowrap">参考年份</span>
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value as AdmissionYear)}
                        className="w-full bg-transparent text-xs font-bold text-[#14213D] focus:outline-none tabular-nums"
                      >
                        {YEARS_DESC.map((y) => (
                          <option key={y} value={y}>
                            {y} 录取{y === '2026/27' ? '（最新）' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={resetAll}
                      className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50 transition-colors"
                      title="重置全部筛选"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Exclusive Highest-Tier Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-gray-500 mr-1 inline-flex items-center gap-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    院校层次：
                  </span>
                  {ALL_TIERS.map((tier) => {
                    const active = selectedTiers.includes(tier);
                    return (
                      <button
                        key={tier}
                        onClick={() => toggleTier(tier)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#14213D] text-white border-[#14213D]'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {tier}
                        <span className={`ml-1 text-[10.5px] tabular-nums ${active ? 'opacity-75' : 'text-gray-400'}`}>
                          {tierCounts[tier] ?? 0}
                        </span>
                      </button>
                    );
                  })}
                  <span className="text-[11px] text-gray-400 ml-1">
                    （按最高层次互斥分类，仅勾 211 不含 985，双一流同理）
                  </span>
                </div>

                {/* Secondary Toggles */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-gray-600">
                  <div className="inline-flex items-center gap-1">
                    <span className="text-gray-400">语言：</span>
                    {(
                      [
                        ['all', '不限'],
                        ['zh', '中文/双语'],
                        ['en', '含英文授课'],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        onClick={() => setLangFilter(id)}
                        className={`px-2 py-0.5 rounded-md ${
                          langFilter === id
                            ? 'bg-gray-800 text-white font-medium'
                            : 'hover:bg-gray-100 text-gray-600'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-1">
                    <span className="text-gray-400">类别：</span>
                    {(
                      [
                        ['all', '全部'],
                        ['normal', '仅普通类'],
                        ['arts', '仅体艺类'],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        onClick={() => setArtsFilter(id)}
                        className={`px-2 py-0.5 rounded-md ${
                          artsFilter === id
                            ? 'bg-gray-800 text-white font-medium'
                            : 'hover:bg-gray-100 text-gray-600'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={onlyWithAdmissions}
                      onChange={(e) => setOnlyWithAdmissions(e.target.checked)}
                      className="rounded border-gray-300 text-[#0F766E] focus:ring-[#0F766E]"
                    />
                    <span>仅看近 3 年有录取记录</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={onlyActive2027}
                      onChange={(e) => setOnlyActive2027(e.target.checked)}
                      className="rounded border-gray-300 text-[#0F766E] focus:ring-[#0F766E]"
                    />
                    <span>仅看 2027/28 仍在招专业</span>
                  </label>
                </div>
              </div>
            </section>

            {/* Results Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-gray-600 tabular-nums">
                {onlyFavorites ? (
                  <>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      我的收藏院校（{groupedUniversities.length} 所）
                    </span>
                    <button
                      onClick={() => setOnlyFavorites(false)}
                      className="text-xs text-[#0F766E] hover:underline font-medium"
                    >
                      返回全部筛选结果
                    </button>
                  </>
                ) : (
                  <>
                    <span>
                      共筛选出 <span className="font-bold text-[#14213D]">{groupedUniversities.length}</span> 所高校、
                      <span className="font-bold text-[#0F766E]">{filteredPrograms.length}</span> 个符合条件的专业
                    </span>
                    <span className="hidden sm:inline text-xs text-gray-400">
                      （点击任意院校进入该校专业列表）
                    </span>
                  </>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="bg-transparent text-gray-700 font-medium focus:outline-none"
                >
                  <option value="score_desc">按录取最低分：由高到低</option>
                  <option value="score_asc">按录取最低分：由低到高</option>
                  <option value="univ_no">按指南高校顺序</option>
                </select>
              </div>
            </div>

            {/* University-First Card Grid (Clean: NO school-wide elective warning box on Home) */}
            {groupedUniversities.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-2">
                {onlyFavorites ? (
                  <>
                    <Star className="w-8 h-8 text-amber-300 mx-auto" />
                    <p className="text-sm font-semibold text-gray-700">还没有收藏任何院校</p>
                    <p className="text-xs text-gray-400">
                      点击任意院校卡片右上角或院校详情页的「☆ 收藏」，即可将心仪高校加入收藏夹（自动保存在本机浏览器）。
                    </p>
                    <button
                      onClick={() => setOnlyFavorites(false)}
                      className="mt-2 px-4 py-1.5 rounded-lg bg-[#14213D] text-white text-xs font-medium hover:bg-[#1E325C]"
                    >
                      浏览全部院校
                    </button>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="text-sm font-semibold text-gray-700">当前筛选条件下没有匹配的院校</p>
                    <p className="text-xs text-gray-400">
                      可以尝试放宽院校层次、取消勾选「仅看近 3 年有录取记录」，或切换分数筛选模式。
                    </p>
                    <button
                      onClick={resetAll}
                      className="mt-2 px-4 py-1.5 rounded-lg bg-[#14213D] text-white text-xs font-medium hover:bg-[#1E325C]"
                    >
                      重置筛选条件
                    </button>
                  </>
                )}
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {groupedUniversities.map(
                  ({ uni, matchedCount, minMatchedScore, sampleMajors }) => {
                    const primaryTier = getPrimaryTier(uni.tiers);
                    const isFav = favoriteSet.has(uni.name_sc);
                    const diffMin =
                      userTotal !== null && minMatchedScore !== null
                        ? userTotal - minMatchedScore
                        : null;

                    return (
                      <div
                        key={uni.no}
                        onClick={() => navigateToUniversity(uni.no)}
                        className={`bg-white rounded-2xl border hover:shadow-sm p-4 cursor-pointer transition-all flex flex-col justify-between group ${
                          isFav
                            ? 'border-amber-300/90 hover:border-amber-400'
                            : 'border-gray-200/90 hover:border-[#0F766E]/60'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-bold text-[#14213D] text-base group-hover:text-[#0F766E] transition-colors truncate">
                                {uni.name_sc}
                              </h3>
                              <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>{uni.province}</span>
                                {uni.is_gba && (
                                  <span className="text-teal-700 font-medium">· 大湾区</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2 py-0.5 rounded-lg bg-teal-50 text-[#0F766E] text-xs font-semibold tabular-nums">
                                {matchedCount} 个专业
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFavorite(uni.name_sc);
                                }}
                                title={isFav ? '取消收藏' : '收藏该院校'}
                                aria-label={isFav ? `取消收藏 ${uni.name_sc}` : `收藏 ${uni.name_sc}`}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  isFav
                                    ? 'bg-amber-50 border-amber-300 text-amber-500 hover:bg-amber-100'
                                    : 'bg-white border-gray-200 text-gray-400 hover:text-amber-500 hover:border-amber-200'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                              </button>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium rounded-md border ${tierBadgeStyle(
                                primaryTier
                              )}`}
                            >
                              {primaryTier}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs bg-[#F8F9FB] rounded-xl p-2.5 tabular-nums">
                            <div>
                              <div className="text-[10.5px] text-gray-400">
                                往年录取最低分
                              </div>
                              <div className="font-bold text-[#0F766E] text-sm mt-0.5">
                                {minMatchedScore !== null ? `${minMatchedScore} 分` : '无录取数据'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10.5px] text-gray-400">
                                与我的分差
                              </div>
                              <div className="mt-0.5">
                                {diffMin !== null ? (
                                  <span
                                    className={`inline-block font-bold text-sm ${
                                      diffMin > 0
                                        ? 'text-emerald-700'
                                        : diffMin === 0
                                        ? 'text-teal-700'
                                        : 'text-rose-600'
                                    }`}
                                  >
                                    {diffMin > 0
                                      ? `高于最低分 +${diffMin} 分`
                                      : diffMin === 0
                                      ? '与最低分持平'
                                      : `低于最低分 ${diffMin} 分`}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-gray-400">
                                    输入三科成绩查看
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                          <span className="truncate max-w-[235px]">
                            含：{sampleMajors.join('、')}
                          </span>
                          <span className="text-[#0F766E] font-semibold shrink-0 inline-flex items-center">
                            进入院校
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  }
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 text-xs text-gray-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            数据整理自香港特区政府教育局《2025/26–2027/28 学年内地高校招收香港中学文凭考试学生计划指南》（含 2024/25–2026/27 录取成绩）。
          </div>
          <div className="text-gray-400 shrink-0">
            免责声明：往年数据仅供参考，最新收生标准以联招办及各高校招生简章为准。
          </div>
        </div>
      </footer>
    </div>
  );
}
