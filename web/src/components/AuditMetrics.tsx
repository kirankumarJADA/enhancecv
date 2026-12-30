import { countLabel } from '../lib/countLabel';
import { useState } from 'react';
import { findStatement } from '../lib/findStatement';
import type { ReviewProps } from './EvidenceReview';

export function AuditMetrics({ audit, resume, busy, onRevise }: ReviewProps) {
  const [selected, setSelected] = useState<number>();
  const stats = audit.stats;
  const rows = stats.statements ?? [];
  const outside = (words: number) => words < 10 || words > 30;
  const cards = [
    { label: 'Quantified', value: stats.quantifiedPercentage + '%', hint: stats.quantifiedBullets + '/' + countLabel(stats.totalBullets, 'statement'),
      weak: stats.quantifiedPercentage < 60, matches: rows.filter(r => !r.quantified),
      prompt: 'Where possible, add a verified result or measure of scale. Keep the original wording if a number would be misleading.' },
    { label: 'Action verbs', value: stats.actionVerbPercentage + '%', hint: countLabel(stats.actionVerbBullets, 'strong opener'),
      weak: stats.actionVerbPercentage < 80, matches: rows.filter(r => !r.description && !r.action),
      prompt: 'Start with a verb that describes your own contribution.' },
    { label: 'Avg length', value: stats.avgBulletWordCount + 'w', hint: 'Target 10–30 words',
      weak: outside(stats.avgBulletWordCount), matches: rows.filter(r => !r.description && outside(r.words)),
      prompt: 'Review statements outside the suggested range of 10–30 words.' },
    { label: 'Read time', value: '~' + stats.readingTimeSeconds + 's', hint: 'Achievement text',
      weak: undefined, matches: rows, prompt: 'Estimated at 200 words per minute, with a 15-second minimum.' },
  ];
  const active = selected === undefined ? undefined : cards[selected];
  return <>
    <div className="audit-metrics">
      {cards.map((card, i) => (
        <button type="button" key={card.label} aria-pressed={selected === i}
          data-tone={!rows.length || card.weak === undefined ? 'neutral' : card.weak ? 'weak' : 'strong'}
          onClick={() => {
            setSelected(selected === i ? undefined : i);
            if (selected !== i) requestAnimationFrame(() => {
              const panel = document.getElementById('metric-statements');
              (panel?.querySelector('textarea') ?? panel)?.focus({preventScroll: true});
              panel?.scrollIntoView({block: 'start'});
            });
          }}>
          {card.label}<strong>{card.value}</strong><small>{card.hint}</small>
        </button>
      ))}
    </div>
    {active && <section id="metric-statements" tabIndex={-1} className="w-full scroll-mt-24 space-y-4 text-sm">
      <h4 className="font-bold">{active.label} · {countLabel(active.matches.length, 'statement')}</h4>
      <p>{!rows.length ? 'Run a new audit with experience or project statements to see examples.' :
        !active.matches.length ? 'All reviewed statements meet this check.' : active.prompt}</p>
      {active.matches.map(({text, location, words}, index) => (
        <div key={location + index + text} className="border-l-2 border-brand-200 pl-4">
          <div className="font-semibold">{location} · {countLabel(words, 'word')}
            {resume && onRevise && findStatement(resume, text) ?
              <StatementEditor location={location} text={text} save={onRevise} busy={busy} /> :
              <span className="block font-normal break-words">{text} — Review this statement in the full editor.</span>}
          </div>
        </div>
      ))}
      <button type="button" className="btn-secondary" onClick={() => setSelected(undefined)}>Close review</button>
    </section>}
  </>;
}

function StatementEditor({location, text, save, busy}: {location: string; text: string; save: NonNullable<ReviewProps['onRevise']>; busy?: boolean}) {
  const [value, setValue] = useState(text);
  return <>
    <textarea aria-label={location} className="input my-2 font-normal" rows={3} value={value} onChange={e => setValue(e.target.value)} />
    {value.trim() !== text && <button type="button" className="btn-primary" disabled={busy || !value.trim()}
      onClick={() => save(text, value.trim())}>Save and recheck</button>}
  </>;
}
