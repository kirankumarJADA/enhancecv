// Curevo AI — Unified Career Application Workflow (Phase 9O)
//
// "PREPARE MY APPLICATION" — The central orchestrator connecting:
// Target Job -> CV Match -> Tailoring -> Truth Guard -> Cover Letter -> Company Research -> Interview Prep -> Export
//
// 100% Public, Free, and Zero-Login.

import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Spinner } from '../components/ui';
import Navbar from '../components/Navbar';
import CompanyResearchModal from '../components/CompanyResearchModal';
import EmailModal from '../components/EmailModal';
import { CURATED_JOBS, type CuratedJob } from '../data/curatedJobs';
import {
  getSavedJobs,
  createApplicationFromJob,
  loadActiveDraftResume,
  type SavedJob,
} from '../lib/jobStorage';

import type {
  ResumeData,
  MatchAnalysis,
  CoverLetterResponse,
  CoverLetterTone,
} from '../types';

type StepNumber = 1 | 2 | 3 | 4 | 5;

const STEPS = [
  { id: 1, title: 'Target Job', subtitle: 'Select or paste vacancy' },
  { id: 2, title: 'Match & Gaps', subtitle: 'Job fit analysis' },
  { id: 3, title: 'Cover Letter', subtitle: 'Role-aligned synthesis' },
  {
    id: 4,
    title: 'Company & Prep',
    subtitle: 'Intelligence & interview questions',
  },
  { id: 5, title: 'Launch & Track', subtitle: 'Add to Kanban & export' },
];

export default function PrepareApplication() {
  const [searchParams] = useSearchParams();

  // Active step
  const [currentStep, setCurrentStep] = useState<StepNumber>(1);

  // Resume state
  const [activeResume, setActiveResume] = useState<ResumeData | null>(null);
  const [candidateName, setCandidateName] = useState('');

  // Job selection state
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [selectedJob, setSelectedJob] = useState<SavedJob | CuratedJob | null>(
    null,
  );
  const [jobTitle, setJobTitle] = useState(searchParams.get('title') || '');
  const [companyName, setCompanyName] = useState(
    searchParams.get('company') || '',
  );
  const [jobDescription, setJobDescription] = useState(
    searchParams.get('description') || '',
  );

  // Step 2: Match state
  const [isMatching, setIsMatching] = useState(false);
  const [matchAnalysis, setMatchAnalysis] = useState<MatchAnalysis | null>(
    null,
  );

  // Step 3: Cover Letter state
  const [coverLetter, setCoverLetter] = useState<string>('');
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [coverTone, setCoverTone] = useState<CoverLetterTone>('professional');

  // Step 4: Company & Interview state
  const [researchCompany, setResearchCompany] = useState<string | null>(null);
  const [interviewQuestions, setInterviewQuestions] = useState<string[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  // Modals
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [failure, setFailure] = useState('');
  const [templateLetter, setTemplateLetter] = useState(false);
  const [templateQuestions, setTemplateQuestions] = useState(false);
  const busy = isMatching || isGeneratingCover || isLoadingQuestions;
  const unlocked = !matchAnalysis
    ? 1
    : !coverLetter.trim()
      ? 2
      : !interviewQuestions.length
        ? 3
        : 5;

  function resetResults() {
    setFailure('');
    setMatchAnalysis(null);
    setCoverLetter('');
    setInterviewQuestions([]);
    setSelectedJob(null);
  }

  useEffect(() => {
    const draft = loadActiveDraftResume();
    if (draft) {
      setActiveResume(draft.resume);
      setCandidateName(draft.name);
    }
    setSavedJobs(getSavedJobs());
  }, []);

  const selectJobPreset = (job: SavedJob | CuratedJob) => {
    resetResults();
    setSelectedJob(job);
    setJobTitle(job.title);
    setCompanyName(job.company);
    setJobDescription(
      [job.description, job.requirements].filter(Boolean).join('\n\n'),
    );
  };

  // Step 2: Run Match Analysis
  const handleRunMatch = async () => {
    if (!jobDescription.trim() || !activeResume) return;
    setFailure('');
    setIsMatching(true);
    try {
      const { match } = await api.post<{ match: MatchAnalysis }>(
        '/public/match',
        {
          resume: activeResume,
          jobText: jobDescription,
        },
      );
      if (
        !Number.isFinite(match?.score) ||
        match.score < 0 ||
        match.score > 100 ||
        !Array.isArray(match.matchedSkills) ||
        !Array.isArray(match.missingSkills)
      )
        throw new Error();
      setMatchAnalysis(match);
      setCurrentStep(2);
    } catch {
      setFailure(
        'Could not calculate a match. Check the job description and try again.',
      );
    } finally {
      setIsMatching(false);
    }
  };

  // Step 3: Generate Cover Letter
  const handleGenerateCoverLetter = async () => {
    if (!jobDescription.trim() || !activeResume) return;
    setFailure('');
    setIsGeneratingCover(true);
    try {
      const { letter, isFallback } = await api.post<CoverLetterResponse>(
        '/public/cover-letter',
        {
          resume: activeResume,
          jobDescription,
          targetRole: jobTitle,
          company: companyName,
          tone: coverTone,
        },
      );
      if (!letter?.paragraphs?.some((p) => p.trim())) throw new Error();
      setCoverLetter(
        [letter.greeting, ...letter.paragraphs, letter.closing]
          .filter(Boolean)
          .join('\n\n'),
      );
      setTemplateLetter(Boolean(isFallback));
      setCurrentStep(3);
    } catch {
      setFailure(
        'Could not generate a letter. Your existing text is unchanged. Please retry.',
      );
    } finally {
      setIsGeneratingCover(false);
    }
  };

  // Step 4: Load Questions
  const handleGenerateInterviewPrep = async () => {
    setFailure('');
    setIsLoadingQuestions(true);
    try {
      const res = await api.post<{
        questions: { question: string }[];
        isFallback?: boolean;
      }>('/public/interview/prep', {
        targetRole: jobTitle,
        company: companyName,
        jobDescription,
        resume: activeResume,
      });
      const questions = res.questions
        .map((q) => q.question.trim())
        .filter(Boolean);
      if (!questions.length) throw new Error();
      setTemplateQuestions(Boolean(res.isFallback));
      setInterviewQuestions(questions);
      setCurrentStep(4);
    } catch {
      setFailure('Interview prompts are unavailable. Please retry.');
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  // Step 5: Add to Applications Kanban
  const handleAddToApplications = () => {
    if (!jobTitle.trim() || !matchAnalysis || !coverLetter.trim()) return;
    try {
      createApplicationFromJob({
        id: `prep_app_${Date.now()}`,
        company: companyName || 'Direct Employer',
        title: jobTitle,
        location: selectedJob?.location || '',
        salary: selectedJob?.salary || '',
        remote_type: selectedJob?.remote_type || 'remote',
        employment_type: selectedJob?.employment_type || 'Full-time',
        description: jobDescription,
        match_score: matchAnalysis?.score,
        requirements: '',
        technologies: [],
        url: selectedJob?.url || '',
        source: 'Prepare Application Hub',
        posted_at: new Date().toISOString().slice(0, 10),
        saved_at: new Date().toISOString(),
      });
      showToast('Saved to the tracker. Mark it applied after submitting.');
    } catch {
      setFailure('Could not save this job. Check browser storage.');
    }
  };

  return (
    <div className="min-h-screen bg-ink-50/40 text-ink-800 font-sans pb-16 selection:bg-brand-100 selection:text-brand-900">
      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 rounded-xl bg-ink-900 text-white px-4 py-2.5 text-xs font-semibold shadow-xl border border-ink-800 animate-fade-in flex items-center gap-2"
        >
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <Navbar ctaText="Build my CV" ctaLink="/builder?mode=create" />

      {/* Main Flow Container */}
      <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 space-y-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">
            Prepare an application
          </h1>
          <p className="text-xs sm:text-sm text-ink-600">
            Choose a job, check your CV, draft a cover letter, research the
            company, and practice for the interview.
          </p>
        </div>

        {!activeResume && (
          <aside className="card p-5" role="status">
            <strong>Start with your own CV</strong>
            <p className="my-2">
              Finish a CV in this browser to compare it with a job. Sample
              profiles are excluded.
            </p>
            <Link to="/builder?mode=improve" className="btn-primary">
              Upload CV
            </Link>{' '}
            <Link to="/builder?mode=create" className="btn-secondary">
              Build CV
            </Link>
          </aside>
        )}
        {failure && (
          <p role="alert" className="text-red-800 p-3 bg-red-50">
            {failure}
          </p>
        )}
        {/* Stepper Progress */}
        <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={busy || s.id > unlocked}
                aria-current={currentStep === s.id ? 'step' : undefined}
                onClick={() => {
                  setFailure('');
                  setCurrentStep(s.id as StepNumber);
                }}
                className={`text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  currentStep === s.id
                    ? 'border-brand-600 bg-brand-50/70 shadow-xs'
                    : currentStep > s.id
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : 'border-ink-100 bg-ink-50/50 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-2xs font-bold uppercase tracking-wider text-slate-400">
                    Step {s.id}
                  </span>
                  {currentStep > s.id && (
                    <span className="text-xs text-emerald-600 font-bold">
                      ✓
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900">
                  {s.title}
                </div>
                <div className="text-2xs text-slate-500 truncate">
                  {s.subtitle}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* STEP 1: TARGET JOB */}
        {currentStep === 1 && (
          <div className="card p-6 space-y-6">
            <div className="border-b border-ink-100 pb-4">
              <span className="text-2xs font-bold text-brand-600 uppercase tracking-wider">
                Step 1 of 5
              </span>
              <h2 className="text-xl font-bold text-ink-900">
                Choose or Paste Target Job Vacancy
              </h2>
              <p className="text-xs text-ink-500 mt-1">
                Select from your saved jobs, curated industry benchmark roles,
                or paste any real vacancy description.
              </p>
            </div>

            {/* Presets Row */}
            <div>
              <label className="block text-xs font-bold text-ink-700 uppercase mb-2">
                Saved & Benchmark Roles
              </label>
              <div className="flex flex-wrap gap-2">
                {[...savedJobs, ...CURATED_JOBS.slice(0, 4)].map((job, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={busy}
                    onClick={() => selectJobPreset(job)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      jobTitle === job.title && companyName === job.company
                        ? 'border-brand-600 bg-brand-50 text-brand-800 font-bold'
                        : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50'
                    }`}
                  >
                    {job.company} — {job.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="plan-role"
                  className="block text-xs font-bold text-ink-700 uppercase mb-1"
                >
                  Job title (required)
                </label>
                <input
                  type="text"
                  id="plan-role"
                  value={jobTitle}
                  disabled={busy}
                  onChange={(e) => {
                    resetResults();
                    setJobTitle(e.target.value);
                  }}
                  placeholder="e.g. Senior Cloud Reliability Engineer"
                  className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-ink-700 uppercase mb-1">
                  Company
                </label>
                <input
                  type="text"
                  aria-label="Company"
                  value={companyName}
                  disabled={busy}
                  onChange={(e) => {
                    resetResults();
                    setCompanyName(e.target.value);
                  }}
                  placeholder="e.g. Monolith Financial Technologies"
                  className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-700 uppercase mb-1">
                Job Description & Key Requirements
              </label>
              <textarea
                rows={6}
                aria-label="Job description"
                value={jobDescription}
                disabled={busy}
                onChange={(e) => {
                  resetResults();
                  setJobDescription(e.target.value);
                }}
                placeholder="Paste the job requirements, qualifications, and role responsibilities here..."
                className="w-full rounded-xl border border-ink-200 p-3 text-xs leading-relaxed font-mono focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 text-ink-800"
              />
            </div>

            <div className="flex flex-wrap gap-3 items-center justify-between pt-4 border-t border-ink-100">
              <span className="text-xs text-ink-500">
                Active CV:{' '}
                <strong className="text-ink-800">
                  {activeResume ? candidateName : 'None'}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleRunMatch}
                disabled={
                  busy ||
                  !activeResume ||
                  !jobDescription.trim() ||
                  !jobTitle.trim()
                }
                className="btn-primary"
              >
                {isMatching && <Spinner className="h-4 w-4 text-white" />}
                <span>
                  {isMatching ? 'Analyzing Match...' : 'Calculate job match →'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: MATCH & GAP ANALYSIS */}
        {currentStep === 2 && matchAnalysis && (
          <div className="card p-6 space-y-6">
            <div className="border-b border-ink-100 pb-4 flex flex-wrap gap-3 items-center justify-between">
              <div>
                <span className="text-2xs font-bold text-brand-600 uppercase tracking-wider">
                  Step 2 of 5
                </span>
                <h2 className="text-xl font-bold text-ink-900">
                  Job match and skill gaps
                </h2>
                <p className="text-xs text-ink-500 mt-1">
                  Target: {jobTitle} at {companyName}
                </p>
              </div>
              <div className="text-right">
                <span className="text-3xl font-extrabold text-brand-600">
                  {matchAnalysis.score}%
                </span>
                <span className="text-2xs text-ink-400 block uppercase font-bold">
                  Overall Match
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Matched Keywords */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <h3 className="text-xs font-bold text-emerald-900 uppercase mb-2">
                  ✓ Matched Authentic Skills (
                  {matchAnalysis.matchedSkills.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {matchAnalysis.matchedSkills.map(
                    (skill: string, idx: number) => (
                      <span
                        key={idx}
                        className="rounded-md bg-white border border-emerald-300 px-2 py-0.5 text-2xs font-bold text-emerald-800"
                      >
                        {skill}
                      </span>
                    ),
                  )}
                </div>
              </div>

              {/* Missing Skills */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <h3 className="text-xs font-bold text-amber-900 uppercase mb-2">
                  ! High-Priority Missing Keywords (
                  {matchAnalysis.missingSkills.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {matchAnalysis.missingSkills.map(
                    (skill: string, idx: number) => (
                      <span
                        key={idx}
                        className="rounded-md bg-white border border-amber-300 px-2 py-0.5 text-2xs font-bold text-amber-800"
                      >
                        {skill}
                      </span>
                    ),
                  )}
                </div>
                <p className="text-2xs text-ink-600 mt-3">
                  Tip: Use the Resume Builder to truthfully incorporate
                  authentic exposure to these keywords.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center justify-between pt-4 border-t border-ink-100">
              <button
                type="button"
                disabled={busy}
                onClick={() => setCurrentStep(1)}
                className="btn-secondary"
              >
                ← Back
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/builder?mode=improve"
                  state={{
                    targetJob: {
                      text: jobDescription,
                      role: jobTitle,
                      company: companyName,
                    },
                  }}
                  className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100 transition"
                >
                  Tailor CV in Builder ↗
                </Link>
                <button
                  type="button"
                  onClick={
                    coverLetter.trim()
                      ? () => setCurrentStep(3)
                      : handleGenerateCoverLetter
                  }
                  disabled={isGeneratingCover}
                  className="btn-primary"
                >
                  {isGeneratingCover && (
                    <Spinner className="h-4 w-4 text-white" />
                  )}
                  <span>
                    {isGeneratingCover
                      ? 'Synthesizing...'
                      : coverLetter.trim()
                        ? 'Review existing letter →'
                        : 'Draft Cover Letter →'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: COVER LETTER */}
        {currentStep === 3 && (
          <div className="card p-6 space-y-6">
            <div className="border-b border-ink-100 pb-4 flex flex-wrap gap-3 items-center justify-between">
              <div>
                <span className="text-2xs font-bold text-brand-600 uppercase tracking-wider">
                  Step 3 of 5
                </span>
                <h2 className="text-xl font-bold text-ink-900">
                  Tailored Cover Letter
                </h2>
                <p className="text-xs text-ink-500 mt-1">
                  {templateLetter ? 'Template draft' : 'AI draft'} for{' '}
                  {jobTitle}. Review every claim before sending.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={coverTone}
                  onChange={(e) =>
                    setCoverTone(e.target.value as CoverLetterTone)
                  }
                  className="rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 bg-white"
                >
                  <option value="professional">Tone: Professional</option>
                  <option value="confident">Tone: Confident & Direct</option>
                  <option value="direct">Tone: Direct</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGenerateCoverLetter}
                  className="btn-secondary !py-1.5 !text-xs cursor-pointer"
                >
                  Regenerate
                </button>
              </div>
            </div>

            <textarea
              rows={12}
              disabled={busy}
              aria-label="Cover letter"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              className="w-full rounded-xl border border-ink-200 p-4 text-xs font-mono leading-relaxed focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 text-ink-800"
            />

            <div className="flex flex-wrap gap-3 items-center justify-between pt-4 border-t border-ink-100">
              <button
                type="button"
                disabled={busy}
                onClick={() => setCurrentStep(2)}
                className="btn-secondary"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleGenerateInterviewPrep}
                disabled={busy || !coverLetter.trim()}
                className="btn-primary"
              >
                {isLoadingQuestions && (
                  <Spinner className="h-4 w-4 text-white" />
                )}
                <span>
                  {isLoadingQuestions
                    ? 'Researching...'
                    : 'Company Research & Interview Prep →'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: COMPANY RESEARCH & INTERVIEW QUESTIONS */}
        {currentStep === 4 && (
          <div className="card p-6 space-y-6">
            <div className="border-b border-ink-100 pb-4 flex flex-wrap gap-3 items-center justify-between">
              <div>
                <span className="text-2xs font-bold text-brand-600 uppercase tracking-wider">
                  Step 4 of 5
                </span>
                <h2 className="text-xl font-bold text-ink-900">
                  Company Intelligence & Interview Preparation
                </h2>
                <p className="text-xs text-ink-500 mt-1">
                  Targeted questions and insights for{' '}
                  {companyName || 'your interview'}.
                </p>
              </div>
              <button
                type="button"
                disabled={!companyName.trim()}
                onClick={() => setResearchCompany(companyName.trim())}
                className="disabled:opacity-50 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100 transition cursor-pointer flex items-center gap-1.5"
              >
                <span>🏢</span> Research {companyName || 'Company'}
              </button>
            </div>

            {/* Generated Questions */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-ink-700 uppercase">
                Anticipated Interview Questions for {jobTitle}
              </h3>
              {templateQuestions && <p>Template practice questions</p>}
              {interviewQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-ink-200 bg-ink-50/60 p-4 text-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-bold text-ink-900">
                      {idx + 1}. "{q}"
                    </span>
                    <Link
                      to={`/interview?tab=star&question=${encodeURIComponent(q)}`}
                      className="shrink-0 text-2xs font-bold text-brand-600 hover:underline"
                    >
                      Practice STAR Story →
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 items-center justify-between pt-4 border-t border-ink-100">
              <button
                type="button"
                disabled={busy}
                onClick={() => setCurrentStep(3)}
                className="btn-secondary"
              >
                ← Back
              </button>
              <button
                type="button"
                disabled={busy || unlocked < 5}
                onClick={() => setCurrentStep(5)}
                className="btn-primary"
              >
                Final Application Package →
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: LAUNCH & TRACK */}
        {currentStep === 5 && (
          <div className="card p-6 space-y-6">
            <div className="border-b border-ink-100 pb-4">
              <span className="text-2xs font-bold text-brand-600 uppercase tracking-wider">
                Step 5 of 5
              </span>
              <h2 className="text-xl font-bold text-ink-900">
                Review your application
              </h2>
              <p className="text-xs text-ink-500 mt-1">
                Review the CV and letter for {jobTitle} before applying. Saving
                a job does not submit an application.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Action 1: Add to Kanban */}
              <div className="rounded-xl border border-ink-200 p-4 bg-ink-50/40 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-2xl">📋</span>
                  <h3 className="text-sm font-bold text-ink-900 mt-2">
                    Track Application
                  </h3>
                  <p className="text-2xs text-ink-500 mt-1">
                    Adds this role to Saved in your local tracker.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddToApplications}
                  className="rounded-lg bg-ink-900 px-4 py-2 text-xs font-bold text-white hover:bg-ink-800 transition cursor-pointer"
                >
                  Add to Tracker
                </button>
              </div>

              {/* Action 2: Mock Interview */}
              <div className="rounded-xl border border-ink-200 p-4 bg-ink-50/40 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-2xl">🎙️</span>
                  <h3 className="text-sm font-bold text-ink-900 mt-2">
                    Mock Interview Simulation
                  </h3>
                  <p className="text-2xs text-ink-500 mt-1">
                    Practice speech-enabled answers with AI interviewer
                    feedback.
                  </p>
                </div>
                <Link
                  to={`/interview?tab=mock&role=${encodeURIComponent(jobTitle)}&company=${encodeURIComponent(companyName)}`}
                  className="btn-primary !py-2 text-center"
                >
                  Start Simulation
                </Link>
              </div>

              {/* Action 3: Email Package */}
              <div className="rounded-xl border border-ink-200 p-4 bg-ink-50/40 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-2xl">✉️</span>
                  <h3 className="text-sm font-bold text-ink-900 mt-2">
                    Email to Myself
                  </h3>
                  <p className="text-2xs text-ink-500 mt-1">
                    Receive a preview of the first 500 characters of your letter
                    and a skills summary.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(true)}
                  className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100 transition cursor-pointer"
                >
                  Email preview
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center justify-between pt-4 border-t border-ink-100">
              <button
                type="button"
                disabled={busy}
                onClick={() => setCurrentStep(4)}
                className="btn-secondary"
              >
                ← Back
              </button>
              <Link to="/applications" className="btn-primary">
                View Applications Kanban Board →
              </Link>
            </div>
          </div>
        )}

        {/* Company Research Modal */}
        <CompanyResearchModal
          isOpen={!!researchCompany}
          onClose={() => setResearchCompany(null)}
          companyName={researchCompany || ''}
        />

        {/* Email Modal */}
        <EmailModal
          isOpen={emailModalOpen}
          onClose={() => setEmailModalOpen(false)}
          title="Email application preview"
          type="resume"
          payload={{
            candidateName,
            resumeSummary: `Target: ${jobTitle} at ${companyName}\n\nCover Letter Preview:\n${coverLetter.slice(0, 500)}...\n\nKey Skills:\n${activeResume?.skills?.technical?.slice(0, 10).join(', ')}`,
          }}
          onSuccess={(msg) => showToast(msg)}
        />
      </main>
    </div>
  );
}
