// Curevo AI core domain types.
// The resume data model is informed by the MIT-licensed atsresume project
// (https://github.com/sauravhathi/atsresume), cleaned up and extended for
// server-side persistence, matching and tailoring.

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'achievements';

export const ALL_SECTIONS: SectionKey[] = [
  'summary',
  'experience',
  'projects',
  'education',
  'skills',
  'certifications',
  'languages',
  'achievements',
];

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  'summary',
  'experience',
  'projects',
  'skills',
  'education',
  'certifications',
  'languages',
  'achievements',
];

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  headline?: string; // current / target job title, e.g. "Java Backend Engineer"
  /** Other public links found in the resume (LeetCode, Twitter, blog…). */
  otherLinks?: string[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  title: string;
  location?: string;
  startDate: string; // "MM/YYYY" or "YYYY" or "" if unknown
  endDate: string; // "" or "Present"
  current: boolean;
  bullets: string[];
  /** Original date text as printed in the source document, e.g. "Jan 2025 – Mar 2025". */
  dateDisplay?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  link?: string;
  description?: string;
  bullets: string[];
  tech?: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field?: string;
  startDate: string;
  endDate: string;
  grade?: string;
  /** Original date text as printed in the source document. */
  dateDisplay?: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer?: string;
  year?: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency?: string;
}

export interface SkillCategory {
  category: string;
  items: string[];
}

export interface SkillsData {
  technical: string[];
  soft: string[];
  categories?: SkillCategory[];
}

export interface CustomSection {
  id: string;          // 'custom_<slug>_<rand>' — also used in sectionOrder
  title: string;       // e.g. Publications, Volunteering, Interests
  bullets: string[];
}

export interface ResumeData {
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skills: SkillsData;
  certifications: CertificationItem[];
  languages: LanguageItem[];
  achievements: string[];
  customSections: CustomSection[];
  sectionOrder: SectionKey[];  // core keys + 'custom_*' ids
  hiddenSections: SectionKey[]; // core keys + 'custom_*' ids
}

export type ResumeKind = 'master' | 'tailored';

export type PageSize = 'A4' | 'LETTER';

export interface JobAnalysis {
  title: string;
  company: string;
  seniority: string;
  yearsRequired: number | null;
  requiredSkills: string[];
  preferredSkills: string[];
  softSkills: string[];
  responsibilities: string[];
  educationRequirements: string[];
  certificationRequirements: string[];
  keywords: string[];
  domainTerms: string[];
}

export type MatchStatus = 'matched' | 'partial' | 'missing' | 'unknown';

export type EvidenceProvenance = 'source_cv' | 'candidate_attested' | 'ai_derived' | 'unsupported';

export interface MatchItem {
  requirement: string;
  type: 'required' | 'preferred' | 'soft' | 'education' | 'certification' | 'responsibility';
  status: MatchStatus;
  evidence: string;
  section?: string;
  actionableAdvice?: string;
  provenance?: EvidenceProvenance;
}

export interface ScoreComponent {
  key: string;
  label: string;
  score: number; // 0-100
  weight: number; // sums to 100 with the others
  detail: string;
}

export type AdvisoryCategory =
  | 'bullet_impact'
  | 'keyword_gap'
  | 'missing_requirement'
  | 'quantification'
  | 'formatting_structure';

export interface AtsAdvisoryRecommendation {
  id: string;
  category: AdvisoryCategory;
  title: string;
  section: string;
  issue: string;
  whyItMatters: string;
  actionableStep: string;
  candidateQuestion?: string; // Discovery question for missing metrics/facts (from ResumeSkills resume-quantifier)
  metricPlaceholder?: string; // e.g. "[X%]" or "[N users]" if candidate has unmeasured results
  requiresCandidateInput: boolean;
}

export interface AtsAdvisory {
  summary: string;
  keyStrengths: string[];
  criticalGaps: string[];
  recommendations: AtsAdvisoryRecommendation[];
  candidateQuestions: string[];
}

export interface MatchAnalysis {
  score: number; // 0-100 Curevo AI Job Match
  breakdown: ScoreComponent[];
  items: MatchItem[];
  matchedSkills: string[];
  partialSkills: string[];
  missingSkills: string[];
  keywordCoverage: { percent: number; matched: string[]; missing: string[] };
  advisory?: AtsAdvisory;
}

export type Severity = 'info' | 'warning' | 'critical';

export interface AtsCheck {
  id: string;
  category: 'formatting' | 'structure' | 'content' | 'skills' | 'readability';
  passed: boolean;
  weight: number;
  message: string;
  recommendation?: string;
  skipped?: boolean;
}

export interface ATSAnalysis {
  overallScore: number;
  formattingScore: number;
  structureScore: number;
  contentScore: number;
  skillsScore: number;
  readabilityScore: number;
  checks: AtsCheck[];
  working: string[];
  issues: { severity: Severity; message: string; recommendation: string }[];
  recommendations: string[];
  metrics: {
    bulletCount: number;
    quantifiedBulletRatio: number;
    actionVerbStartRatio: number;
    averageBulletWords: number;
    technicalSkillCount: number;
    estimatedPages: number;
  };
  completeness: {
    isComplete: boolean;
    totalChecks: number;
    evaluatedChecks: number;
    skippedChecks: number;
    status: 'complete' | 'partial' | 'inconclusive';
  };
  /** Comprehensive Advanced ATS Audit across 9 evaluation dimensions */
  audit?: AdvancedAtsAudit;
}

export type AuditDimensionKey =
  | 'parsing'
  | 'quantification'
  | 'repetition'
  | 'spelling'
  | 'consistency'
  | 'sections'
  | 'essentials'
  | 'recruiter'
  | 'inclusivity';

export interface AuditFinding {
  id: string;
  dimension: AuditDimensionKey;
  severity: 'critical' | 'warning' | 'info' | 'positive';
  title: string;
  message: string;
  recommendation?: string;
  evidence?: string;
  suggestion?: string;
  location?: string;
}

export interface DimensionAuditResult {
  key: AuditDimensionKey;
  label: string;
  score: number;
  weight: number;
  status: 'exceptional' | 'good' | 'needs_improvement' | 'critical';
  summary: string;
  findings: AuditFinding[];
  metrics?: Record<string, string | number | boolean>;
}

export interface AdvancedAtsAudit {
  overallScore: number;
  rating: 'exceptional' | 'competitive' | 'moderate' | 'needs_work';
  summary: string;
  dimensions: Record<AuditDimensionKey, DimensionAuditResult>;
  allFindings: AuditFinding[];
  quickWins: AuditFinding[];
  strengths: AuditFinding[];
  stats: {
    totalFindings: number;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
    positiveCount: number;
    quantifiedBullets: number;
    totalBullets: number;
    statements?: Array<{ description: boolean; text: string; location: string; quantified: boolean; action: boolean; words: number }>;
    quantifiedPercentage: number;
    actionVerbBullets: number;
    actionVerbPercentage: number;
    avgBulletWordCount: number;
    readingTimeSeconds: number;
  };
}

export interface TruthCheck {
  bullet: string;
  status: 'supported' | 'warning' | 'reverted';
  unsupportedClaims: string[];
  note?: string;
}

export interface TruthReport {
  passedAll: boolean;
  checks: TruthCheck[];
  autoFixed: string[];
}

export type ChangeType = 'summary' | 'bullet' | 'phrasing' | 'order' | 'emphasis';

export interface ChangeLogEntry {
  type: ChangeType;
  section: string;
  before: string;
  after: string;
  reason: string;
  /** Human-friendly taxonomy label, e.g. "bullet_rewrite". */
  label?: string;
  /** Where the supporting facts come from — never claimed if unsupported. */
  evidence?: string;
  /** Provenance of the modification */
  provenance?: 'source_cv' | 'candidate_attested' | 'ai_derived';
}

export interface TailoringResult {
  resume: ResumeData;
  targetRole?: string;
  changeLog: ChangeLogEntry[];
  truth: TruthReport;
}

export interface Suggestion {
  id: string;
  section: string;
  itemId?: string;
  bulletIndex?: number;
  kind: 'bullet' | 'summary' | 'skill' | 'quantification';
  current: string;
  suggested: string;
  reason: string;
}

export interface CoverLetter {
  greeting: string;
  paragraphs: string[];
  closing: string;
}

export type CoverLetterTone = 'professional' | 'confident' | 'enthusiastic' | 'direct';

export interface CoverLetterRequest {
  resume: ResumeData;
  jobDescription?: string;
  targetRole?: string;
  company?: string;
  tone?: CoverLetterTone;
}

export interface CoverLetterResponse {
  letter: CoverLetter;
  targetRole?: string;
  company?: string;
  rejectedCount: number;
  warnings?: string[];
  provider: string;
  model: string;
  isFallback: boolean;
  truthNotes?: string[];
}
