import { useState } from 'react';
import { ArrowRight, Link2, FileText } from 'lucide-react';
import { api } from '../api';
import { profileTips, splitProfile } from '../lib/linkedinReview';

type Preview = {
  url: string;
  title: string;
  headline: string;
  snippet: string;
};
type Fields = ReturnType<typeof splitProfile>;

export default function LinkedInImport({
  target,
  onUse,
}: {
  target: string;
  onUse: (fields: Fields) => void;
}) {
  const [link, setLink] = useState('');
  const [owner, setOwner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [raw, setRaw] = useState('');
  const [paste, setPaste] = useState(false);
  const fields = paste
    ? splitProfile(raw)
    : { headline: preview?.headline || '', about: '', skills: '' };
  const content = paste ? raw : preview?.snippet || '';
  const ready = paste ? raw.trim().length >= 10 : !!preview;
  async function lookup() {
    setBusy(true);
    setError('');
    setPreview(null);
    try {
      const result = await api.post<{ preview: Preview }>(
        '/public/linkedin/preview',
        { profileUrl: link.trim().split(/[?#]/)[0], ownProfile: owner },
      );
      if (!result.preview) throw new Error('No preview was available.');
      setPreview(result.preview);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not fetch the public preview.',
      );
      setPaste(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card p-5 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight">
          Review your LinkedIn profile
        </h2>
        <button
          className="btn-secondary"
          disabled={busy}
          onClick={() => {
            setPaste(!paste);
            setError('');
          }}
        >
          {paste ? <Link2 size={16} /> : <FileText size={16} />}
          {paste ? 'Use profile link' : 'Paste profile text'}
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="text-sm text-amber-900 bg-amber-50 p-3 rounded-lg"
        >
          {error}
        </p>
      )}
      {paste ? (
        <div>
          <label className="label" htmlFor="profile-copy">
            Paste your headline first, then your About text. Include section
            headings if copying more.
          </label>
          <textarea
            id="profile-copy"
            rows={6}
            className="input"
            maxLength={18000}
            placeholder={
              'Product designer | Accessible mobile apps\nAbout\nI design…'
            }
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
          <p className="text-xs text-slate-600">
            The quick review runs in this browser. Only selected fields move
            into the form below.
          </p>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void lookup();
          }}
        >
          <label htmlFor="linkedin-link" className="label">
            Your LinkedIn profile link
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="linkedin-link"
              className="input flex-1 min-w-0"
              placeholder="https://www.linkedin.com/in/your-name/"
              inputMode="url"
              required
              maxLength={2048}
              disabled={busy}
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setPreview(null);
              }}
            />
            <button
              className="btn-primary"
              disabled={!owner || !link.trim() || busy}
            >
              {busy ? 'Finding profile…' : 'Fetch and review'}
              <ArrowRight size={16} />
            </button>
          </div>
          <label className="flex gap-2 items-start text-sm text-slate-700">
            <input
              className="mt-1"
              type="checkbox"
              checked={owner}
              disabled={busy}
              onChange={(e) => setOwner(e.target.checked)}
            />
            This is my profile. Send my public link to the search provider for a
            preview.
          </label>
          <p className="text-xs text-slate-500">
            Only indexed text is available. Private sections and recent changes
            may be missing.
          </p>
        </form>
      )}
      {ready && (
        <div className="bg-brand-50 rounded-xl p-4 sm:p-5 text-sm space-y-3 break-words">
          <h3 className="font-bold">
            {paste ? 'Quick review of pasted text' : 'Public search preview'}
          </h3>
          {!paste && preview && (
            <div>
              <a
                className="underline font-semibold text-brand-800"
                href={preview.url}
                target="_blank"
                rel="noreferrer"
              >
                {preview.title || preview.url}
              </a>
              <p className="mt-1">{preview.snippet}</p>
            </div>
          )}
          <ul className="list-disc pl-5 space-y-2">
            {profileTips(fields.headline, content, target).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {fields.headline && (
            <p>
              <b>Headline to import</b> · {fields.headline}
            </p>
          )}
          {(fields.headline || fields.about || fields.skills) && (
            <button className="btn-secondary" onClick={() => onUse(fields)}>
              {paste ? 'Use extracted fields' : 'Use suggested headline'}
              <ArrowRight size={15} />
            </button>
          )}
          <p className="text-xs text-slate-600">
            Check the extracted text below before running the full optimizer.
            Search excerpts are never used as your About section.
          </p>
        </div>
      )}
    </section>
  );
}
