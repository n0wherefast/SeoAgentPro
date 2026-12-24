// ═══════════════════════════════════════════════════════════════════════════════
// Radar / Chart Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface RadarDataset {
  label: string;
  data: number[];
}

export interface RadarData {
  labels: string[];
  datasets: RadarDataset[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// SEO Issue Types
// ═══════════════════════════════════════════════════════════════════════════════

export type IssueSeverity = "error" | "warning" | "notice";
export type IssueCategory = "technical" | "onpage" | "content" | "social" | "security" | "performance" | "ux" | "structure";
export type IssueDifficulty = "easy" | "medium" | "hard";

export interface SeoIssue {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  penalty: number;
  difficulty: IssueDifficulty;
  description: string;
  suggested_fix: string;
  snippet_code?: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AI Fix Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface AiFixItem {
  error_id: string;
  ai_fix: string;
}

export interface AutofixReport {
  summary?: string;
  fixes?: {
    error_id: string;
    priority?: string;
    explanation?: string;
    fix_code?: string;
    fix_text?: string;
  }[];
  roadmap?: string[];
  [key: string]: unknown;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Technical Check Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface SecurityHeaders {
  x_frame_options: boolean;
  content_security_policy: boolean;
  x_content_type_options: boolean;
  referrer_policy: boolean;
}

export interface TechnicalFlags {
  robots_txt_found: boolean;
  robots_contains_sitemap: boolean;
  sitemap_found: boolean;
  sitemap_url: string | null;
  https: boolean;
  status_code: number;
  meta_robots: string | null;
  canonical: string | null;
  canonical_ok: boolean;
  meta_viewport: boolean;
  favicon: boolean;
  open_graph_present: boolean;
  twitter_card_present: boolean;
  structured_data_present: boolean;
  compression: boolean;
  security_headers: SecurityHeaders;
}

export interface TechnicalData {
  technical_flags: TechnicalFlags;
  technical_errors: SeoIssue[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// Authority & Ranking Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface ScoreSet {
  authority: number | null;
  content: number | null;
  performance: number | null;
  technical: number | null;
  keyword_coverage: number;
}

export interface RankingData {
  winner: "you" | "competitor" | "tie";
  my_overall: number;
  comp_overall: number;
  my_scores: ScoreSet;
  comp_scores: ScoreSet;
  delta: Record<string, number | null>;
}

export interface AuthorityData {
  your_authority: number | null;
  competitor_authority: number | null;
  ranking: RankingData | null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SEO Score Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface SeoScore {
  final_score: number;
  score?: number;
  category_breakdown?: Record<string, number>;
  performance_score?: number | null;
  errors?: SeoIssue[];
  errors_by_category?: Record<string, SeoIssue[]>;
  severity_summary?: { error: number; warning: number; notice: number };
  [key: string]: unknown;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Keyword Analysis Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface Keyword {
  kw: string;
  score?: number;
}

export interface KeywordClusters {
  clusters: Record<string, string[]>;
  centroids: string[][];
}

export interface KeywordAnalysis {
  your_keywords?: (Keyword | string)[];
  competitor_keywords?: (Keyword | string)[];
  keyword_overlap?: string[];
  keyword_gap?: string[];
  clusters?: KeywordClusters | Record<string, string[]>;
  [key: string]: unknown;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Performance Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface PerformanceData {
  performance_score?: number | null;
  metrics?: Record<string, unknown>;
  [key: string]: unknown;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Scraped Data Types
// ═══════════════════════════════════════════════════════════════════════════════

export interface ScrapedData {
  title?: string;
  meta_description?: string;
  paragraphs?: string[];
  [key: string]: unknown;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Main Response Type
// ═══════════════════════════════════════════════════════════════════════════════

export interface ScanFullResponse {
  url: string;
  scraped: ScrapedData;
  technical: TechnicalData;
  onpage_errors: SeoIssue[];
  performance: PerformanceData;
  authority: AuthorityData;
  seo_score: SeoScore;
  ai_schema?: string;
  ai_expanded_content?: string;
  /** Structured AI fixes, one per issue */
  fixes?: { issue_id: string; explanation?: string; code_snippet?: string }[];
  /** Competitors found automatically (auto_competitors) */
  competitors?: { name?: string; url?: string; snippet?: string; source?: string; compared?: boolean }[];
  /** Final Markdown report with the roadmap */
  report?: string | { content: string };
  competitor_scan?: Record<string, unknown>;
  compare_report?: {
    radar?: RadarData;
    [key: string]: unknown;
  } | null;
  ai_strategy?: string | null;
  ranking?: RankingData;
  radar?: RadarData;
  keyword_analysis?: KeywordAnalysis;
  sitemap_analysis?: Record<string, unknown>;
}

