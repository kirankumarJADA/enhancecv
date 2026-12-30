// Shared frontend types (mirror of server domain model)

export type PageSize = 'A4' | 'LETTER';

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'achievements';

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  headline?: string;
  /** Other public links found during resume import (LeetCode, blog…). */
  otherLinks?: string[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  title: string;
  location?: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
  /** Original date text from the imported document, e.g. "Jan 2025 – Mar 2025". */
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
  /** Original date text from the imported document. */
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

export interface CustomSection {
  id: string;
  title: string;
  bullets: string[];
}

export interface ResumeData {
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skills: { technical: string[]; soft: string[]; categories?: { category: string; items: string[] }[] };
  certifications: CertificationItem[];
  languages: LanguageItem[];
  achievements: string[];
  customSections: CustomSection[];
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
}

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
  score: number;
  weight: number;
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
  score: number;
  breakdown: ScoreComponent[];
  items: MatchItem[];
  matchedSkills: string[];
  partialSkills: string[];
  missingSkills: string[];
  keywordCoverage: { percent: number; matched: string[]; missing: string[] };
  advisory?: AtsAdvisory;
}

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
  issues: { severity: string; message: string; recommendation: string }[];
  recommendations: string[];
  metrics: {
    bulletCount: number;
    quantifiedBulletRatio: number;
    actionVerbStartRatio: number;
    averageBulletWords: number;
    technicalSkillCount: number;
    estimatedPages: number;
  };
  completeness?: {
    isComplete: boolean;
    totalChecks: number;
    evaluatedChecks: number;
    skippedChecks: number;
    status: 'complete' | 'partial' | 'inconclusive';
  };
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

export interface ChangeLogEntry {
  type: string;
  section: string;
  before: string;
  after: string;
  reason: string;
  label?: string;
  evidence?: string;
  provenance?: 'source_cv' | 'candidate_attested' | 'ai_derived';
}

export interface TruthReport {
  passedAll: boolean;
  checks: { bullet: string; status: 'supported' | 'warning' | 'reverted'; unsupportedClaims: string[]; note?: string }[];
  autoFixed: string[];
}

export interface Suggestion {
  id: string;
  section: string;
  itemId?: string;
  bulletIndex?: number;
  kind: string;
  current: string;
  suggested: string;
  reason: string;
}

export interface AgentMeta {
  provider: string;
  model: string;
  usedAi: boolean;
  iterations: number;
  repairCount: number;
  rejectedCount: number;
  errorCode?: string;
  aiConfigured: boolean;
  critique?: { summary: string; notes: string[] };
  advisory?: AtsAdvisory;
}

export interface AiStatus {
  enabled: boolean;
  provider: string;
  model: string;
  maxIterations: number;
}


export interface User {
  id: string;
  email: string;
  name: string;
  targetRole?: string;
  onboarded?: boolean;
  emailVerified?: boolean;
  role?: string;
}

export interface UsageSnapshot {
  plan: string;
  period: string;
  aiConfigured?: boolean;
  features: { feature: string; used: number; limit: number }[];
}

export interface BillingPlan {
  id: string;
  label: string;
  description: string;
  limits: Record<string, number>;
}

export interface BillingStatus {
  billingConfigured: boolean;
  plan: string;
  subscription: {
    plan: string;
    status: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    hasPaymentMethod: boolean;
  } | null;
}

export type ApplicationStatus = 'SAVED' | 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'REJECTED' | 'WITHDRAWN';

export interface Application {
  id: string;
  company: string;
  role: string;
  job_url: string;
  location: string;
  salary: string;
  job_id: string | null;
  resume_id: string | null;
  cover_letter_id: string | null;
  template_id: string;
  applied_date: string;
  notes: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  job_title: string | null;
}

export interface ResumeTemplate {
  id: string;
  name: string;
  description: string;
  atsSafe: boolean;
  bestFor: string[];
}

export interface TemplateRecommendation {
  templateId: string;
  reason: string;
  template: ResumeTemplate;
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

export interface CoverLetterSummary {
  id: string;
  title: string;
  letter: CoverLetter;
  createdAt: string;
  updatedAt: string;
}

export interface LinkedinSuggestions {
  headline: string;
  about: string;
  experienceBullets: { itemId: string; index: number; current: string; suggested: string; reason: string }[];
  skills: string[];
  summaryNote: string;
}

export interface ResumeSummary {
  id: string;
  kind: 'master' | 'tailored';
  title: string;
  atsScore: number | null;
  jobId: string | null;
  jobTitle: string | null;
  targetRole?: string;
  targetCompany?: string;
  truthGuardResult?: any;
  createdAt: string;
  updatedAt: string;
}


export interface MasterCvVersionSummary {
  id: string;
  masterCvId: string;
  versionNumber: number;
  versionLabel: string;
  contentSnapshot: ResumeData;
  source: 'manual' | 'autosave' | 'restore' | 'import';
  createdAt: string;
}

export interface MasterCvData {
  id: string;
  title: string;
  targetRole?: string;
  content: ResumeData;
  revision: number;
  atsScore: number | null;
  completeness: number;
  updatedAt: string;
  createdAt?: string;
}

export interface TailoredResumeRecord {
  id: string;
  masterCvVersionId?: string | null;
  title: string;
  targetRole: string;
  targetCompany: string;
  jobDescriptionSnapshot?: string;
  resumeContent: ResumeData;
  atsScore: number | null;
  atsBreakdown?: any;
  truthGuardResult?: any;
  createdAt: string;
  updatedAt: string;
}
