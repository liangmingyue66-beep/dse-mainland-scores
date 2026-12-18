export type AdmissionYear = '2024/25' | '2025/26' | '2026/27';

export interface YearlyUniStat {
  admitted: number;
  programs_with_adm: number;
  min_score: number | null;
  median_score: number | null;
  max_score: number | null;
}

export interface University {
  no: number;
  name_sc: string;
  name_tc: string;
  province: string;
  city: string;
  is_gba: boolean;
  tiers: string[];
  general_req: string | null;
  general_elective_req: string | null;
  tuition: string | null;
  handbook_page: number;
  yearly_stats: Record<AdmissionYear, YearlyUniStat>;
}

export interface YearRecord {
  admitted: number | null;
  hi: [string, string, string] | null;
  hi_sum: number | null;
  lo: [string, string, string] | null;
  lo_sum: number | null;
  min_pref: number | null;
  shared: boolean;
  sg: string;
  note: string | null;
  hb: string;
  pg: number;
  pdf_pg: number;
}

export interface Program {
  id: number;
  u: number;
  dept: string;
  major: string;
  coop: boolean;
  lang: string;
  arts: boolean;
  plan: string;
  extra_req: string;
  interview: string;
  art_exam: string;
  active_2027: boolean;
  years: Partial<Record<AdmissionYear, YearRecord>>;
}

export interface AuditEntry {
  adm_year: AdmissionYear;
  handbook: string;
  universities: number;
  extracted_unis: number;
  rows: number;
  adm_rows: number;
  dedup_students: number;
  official_students: number;
  coverage_pct: number;
  y_misaligned: number;
}

export interface DseDataset {
  generated_at: string;
  years: AdmissionYear[];
  universities: University[];
  programs: Program[];
  audits: AuditEntry[];
}
