import { AdmissionYear, Program, YearRecord } from '../types';

export const DSE_GRADES = ['5**', '5*', '5', '4', '3', '2', '1'] as const;
export type DseGrade = (typeof DSE_GRADES)[number];

export const GRADE_POINTS: Record<string, number> = {
  '5**': 7,
  '5*': 6,
  '5': 5,
  '4': 4,
  '3': 3,
  '2': 2,
  '1': 1,
};

/** Newest year FIRST (left-to-right & top-to-bottom across the entire app) */
export const YEARS_DESC: AdmissionYear[] = ['2026/27', '2025/26', '2024/25'];

/** Exclusive highest-tier buckets: selecting 211 excludes 985; selecting 双一流 excludes 985 & 211 */
export const ALL_TIERS = [
  '985',
  '211',
  '双一流',
  '中外合作',
  '内地香港合作',
  '普通公办本科',
  '民办本科',
  '独立学院',
] as const;

export type PrimaryTier = (typeof ALL_TIERS)[number];

/** Compute a university's single exclusive highest tier */
export function getPrimaryTier(tiers: string[]): PrimaryTier {
  for (const t of ALL_TIERS) {
    if (tiers.includes(t)) return t;
  }
  return '普通公办本科';
}

export function gradeToPoints(g: string | ''): number | null {
  if (!g) return null;
  return GRADE_POINTS[g] ?? null;
}

export function effectiveLowSum(rec?: YearRecord | null): number | null {
  if (!rec || rec.admitted === null) return null;
  return rec.lo_sum !== null ? rec.lo_sum : rec.hi_sum;
}

export function effectiveLowGrades(rec?: YearRecord | null): [string, string, string] | null {
  if (!rec || rec.admitted === null) return null;
  return rec.lo !== null ? rec.lo : rec.hi;
}

export function resolveDisplayRecord(
  prog: Program,
  selectedYear: AdmissionYear
): {
  year: AdmissionYear;
  rec: YearRecord | null;
  isFallback: boolean;
  selectedNote: string | null;
} {
  const direct = prog.years[selectedYear];
  if (direct && direct.admitted !== null) {
    return { year: selectedYear, rec: direct, isFallback: false, selectedNote: direct.note };
  }
  const order: AdmissionYear[] = [selectedYear, ...YEARS_DESC.filter((y) => y !== selectedYear)];
  for (const y of order) {
    const r = prog.years[y];
    if (r && r.admitted !== null) {
      return {
        year: y,
        rec: r,
        isFallback: y !== selectedYear,
        selectedNote: direct?.note ?? null,
      };
    }
  }
  return {
    year: selectedYear,
    rec: direct ?? null,
    isFallback: false,
    selectedNote: direct?.note ?? null,
  };
}

export function prefLabel(pref: number | null): { text: string; short: string; tone: 'hot' | 'mid' | 'open' } {
  if (pref === 1) return { text: '仅第1志愿', short: '第1志愿', tone: 'hot' };
  if (pref === 2) return { text: '至第2志愿', short: '第2志愿', tone: 'mid' };
  if (pref === 3) return { text: '至第3志愿', short: '第3志愿', tone: 'mid' };
  if (pref === 4) return { text: '至第4志愿', short: '第4志愿', tone: 'open' };
  if (pref === 5) return { text: '第一补录', short: '补录1', tone: 'open' };
  if (pref === 6) return { text: '第二补录', short: '补录2', tone: 'open' };
  return { text: '--', short: '--', tone: 'open' };
}

export function tierBadgeStyle(tier: string): string {
  switch (tier) {
    case '985':
      return 'bg-[#14213D] text-white border-[#14213D]';
    case '211':
      return 'bg-[#1E3A5F]/10 text-[#1E3A5F] border-[#1E3A5F]/25';
    case '双一流':
      return 'bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/25';
    case '中外合作':
    case '内地香港合作':
      return 'bg-[#4F46E5]/10 text-[#4338CA] border-[#4F46E5]/25';
    case '独立学院':
      return 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25';
    case '民办本科':
      return 'bg-[#6B7280]/10 text-[#4B5563] border-[#6B7280]/25';
    default:
      return 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]';
  }
}

export function formatGrades(g: [string, string, string] | null): string {
  if (!g) return '--';
  return `${g[0]} / ${g[1]} / ${g[2]}`;
}
