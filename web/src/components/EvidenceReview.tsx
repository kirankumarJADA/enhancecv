import { countLabel } from '../lib/countLabel';
import { useState } from 'react';
import { ChevronDown, PencilLine } from 'lucide-react';
import type { AdvancedAtsAudit, ResumeData } from '../types';
import { findStatement } from '../lib/findStatement';

export interface ReviewProps {
  audit: AdvancedAtsAudit;
  resume?: ResumeData;
  onRevise?: (original: string, replacement: string) => void;
  busy?: boolean;
}

export function EvidenceReview({ audit, resume, onRevise, busy }: ReviewProps) {
  const [editing, select] = useState('');
  const [draft, change] = useState('');
  const results = audit.dimensions.quantification.findings.filter(
    (item) => item.evidence,
  );
  const dimensions = Object.values(audit.dimensions);
  return (
    <div className="mt-4 divide-y divide-slate-200 text-sm">
      <details className="group py-3">
        <summary className="flex items-center justify-between cursor-pointer font-bold text-brand-800">
          How your score adds up
          <ChevronDown
            size={18}
            className="group-open:rotate-180 transition-transform"
          />
        </summary>
        <p className="mt-3 text-slate-600">
          Each result is multiplied by its weight. We round the total once,
          after adding all nine contributions. Job match is scored separately.
        </p>
        <table className="w-full mt-4 text-right tabular-nums text-xs sm:text-sm">
          <thead>
            <tr className="text-slate-500">
              <th className="text-left">Check</th>
              <th>Score</th>
              <th>Weight</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            {dimensions.map((d) => (
              <tr key={d.key} className="border-b border-slate-100">
                <th className="text-left font-medium py-2 pr-2" scope="row">
                  {d.label}
                </th>
                <td>{d.score}</td>
                <td>{d.weight}%</td>
                <td className="font-bold text-brand-800">
                  {((d.score * d.weight) / 100).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3} className="text-left pt-3">
                Rounded total
              </th>
              <td className="font-bold pt-3">{audit.overallScore}/100</td>
            </tr>
          </tfoot>
        </table>
      </details>
      {results.length > 0 && (
        <details className="group py-3">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-brand-800">
            Review measurable results · {audit.stats.quantifiedBullets} of{' '}
            {countLabel(audit.stats.totalBullets, 'statement')}
            <ChevronDown
              size={18}
              className="group-open:rotate-180 transition-transform"
            />
          </summary>
          <p className="mt-3 text-slate-600">
            Examples from your CV are shown below. A number can describe scale
            or impact. Check the baseline and measurement period. Label test
            results clearly and only include figures you can verify.
          </p>
          {results.map((item) => {
            const text = item.evidence!;
            const editable = resume && onRevise && findStatement(resume, text);
            return (
              <section
                key={item.id}
                className="mt-4 border-l-2 border-brand-300 pl-4 break-words"
              >
                <h4 className="font-bold text-slate-800">{item.location}</h4>
                <p className="my-1 text-xs text-slate-600">
                  {item.severity === 'positive'
                    ? item.title
                    : 'What changed as a result of this work?'}
                </p>
                {editing === item.id && editable ? (
                  <>
                    <textarea
                      aria-label="Edit statement"
                      rows={4}
                      value={draft}
                      onChange={(e) => change(e.target.value)}
                      className="input my-2"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={
                          busy || !draft.trim() || text === draft.trim()
                        }
                        onClick={() => {
                          onRevise?.(text, draft.trim());
                          select('');
                        }}
                      >
                        Save and recheck
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => select('')}
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p>{text}</p>
                    {editable && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-brand-700 font-bold mt-2"
                        onClick={() => {
                          select(item.id);
                          change(text);
                        }}
                      >
                        <PencilLine size={14} /> Edit statement
                      </button>
                    )}
                  </>
                )}
              </section>
            );
          })}
        </details>
      )}
    </div>
  );
}
