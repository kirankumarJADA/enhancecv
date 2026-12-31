import { useEffect, useRef, useState } from 'react';
import { Check, Download, Eye, FileText, X } from 'lucide-react';
import type { ResumeData, PageSize } from '../types';
import ResumePreview from './ResumePreview';
import { requestPdf } from '../api';
import './Studio.css';

const sections = [
  'Contact',
  'Role & skills',
  'Experience',
  'Education',
  'Projects',
  'Certificates',
];

export function DraftPanel({
  draft,
  template,
  pageSize,
  marginDensity,
  sample,
}: {
  draft: ResumeData;
  template: string;
  pageSize: PageSize;
  marginDensity: 'compact' | 'normal' | 'spacious';
  sample: () => void;
}) {
  const p = draft.personal;
  const started = [
    p.fullName.trim() && p.email.trim(),
    p.headline || draft.skills.technical.length,
    draft.experience.length,
    draft.education.length,
    draft.projects.length,
    draft.certifications.length,
  ];
  const empty =
    !started.some(Boolean) && !Object.values(p).some((value) => value?.length);
  const [show, setShow] = useState(false);
  return (
    <aside className="draft-panel">
      <nav aria-label="Jump to CV section">
        {sections.map((section, i) => (
          <a key={section} href={'#part-' + i} data-filled={!!started[i]}>
            {started[i] ? <Check size={14} /> : i + 1} {section}
          </a>
        ))}
      </nav>
      <div className="draft-toolbar">
        <strong>
          <FileText size={17} /> Live draft
        </strong>
        <button type="button" onClick={sample}>
          Explore a sample
        </button>
        <button
          type="button"
          className="lg:hidden"
          aria-expanded={show}
          onClick={() => setShow(!show)}
        >
          {show ? 'Hide' : 'Show'} draft
        </button>
      </div>
      {p.headline && (
        <p className="text-xs text-slate-600 mb-3 break-words">
          Target role for tailoring · {p.headline}
        </p>
      )}
      <div className={'draft-stage ' + (show ? '' : 'hidden lg:block')}>
        <div className="draft-sheet">
          <ResumePreview
            resume={draft}
            template={template}
            pageSize={pageSize}
            marginDensity={marginDensity}
          />
          {empty && (
            <div className="draft-lines" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="hidden lg:block text-sm text-slate-600 mt-3">
        {empty
          ? 'Your details will appear here as you type.'
          : !p.email
            ? 'Add an email so employers can reach you.'
            : !draft.experience.length && !draft.projects.length
              ? 'Add a project or role to show how you used your skills.'
              : draft.experience.some((e) => !e.bullets.length)
                ? 'Add a contribution or result for each role.'
                : 'Check the dates and contact details before exporting.'}
      </p>
    </aside>
  );
}

export function PdfProof({
  payload,
  filename,
}: {
  payload: unknown;
  filename: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const controller = useRef<AbortController>();
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => () => controller.current?.abort(), []);
  async function open() {
    const request = new AbortController();
    controller.current = request;
    setError('');
    dialog.current?.showModal();
    try {
      const blob = await requestPdf('/public/pdf', payload, request.signal);
      if (!request.signal.aborted) setUrl(URL.createObjectURL(blob));
    } catch {
      if (!request.signal.aborted)
        setError(
          'Could not generate the PDF. Close this window and try again.',
        );
    }
  }
  return (
    <>
      <button
        type="button"
        className="btn-secondary text-xs whitespace-nowrap"
        onClick={open}
      >
        <Eye size={16} /> View PDF
      </button>
      <dialog
        ref={dialog}
        className="pdf-proof"
        aria-label="PDF preview"
        onClose={() => {
          controller.current?.abort();
          setUrl('');
        }}
      >
        <header>
          <strong>PDF preview</strong>
          {url && (
            <a href={url} className="btn-primary" download={filename}>
              <Download size={15} /> Save PDF
            </a>
          )}
          <button
            type="button"
            aria-label="Close PDF preview"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
        </header>
        {url ? (
          <iframe title="Generated CV PDF" src={url} />
        ) : (
          <p role="status">{error || 'Preparing your PDF…'}</p>
        )}
      </dialog>
    </>
  );
}
export function WritingHint({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const longest = Math.max(0, ...lines.map((s) => s.split(/\s+/).length));
  const tip = !lines.length
    ? 'Start with what you did, how you did it and what changed.'
    : longest > 35
      ? 'One line is over 35 words. Split it into shorter achievements.'
      : lines.some((line) =>
            /^(?:[-*•]\s*)?(?:responsible for|helped with|worked on)\b/i.test(
              line,
            ),
          )
        ? 'Replace a general opening with your specific action, such as “tested” or “designed”.'
        : 'Include results you can verify. A concrete outcome works even without numbers.';
  return (
    <p className="writing-hint">
      <span>{tip}</span>
      <span>
        {lines.length} {lines.length === 1 ? 'bullet' : 'bullets'}
      </span>
    </p>
  );
}
