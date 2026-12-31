import { templateStyle, orderedSections } from '../../../server/src/lib/templateConfigs';
// Live A4-style resume preview. Mirrors the server-side PDF layout
// (single column, standard headings, simple bullets) so what you edit is
// what you download.

import type { ResumeData, SectionKey, PageSize } from '../types';

const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Professional Experience',
  projects: 'Projects',
  education: 'Education',
  skills: 'Technical Skills',
  certifications: 'Certifications',
  languages: 'Languages',
  achievements: 'Achievements',
};

function Heading({ children }: { children: React.ReactNode }) {
  return <div className="paper-heading">{children}</div>;
}

function Dates({ start, end, current, fallback }: { start?: string; end?: string; current?: boolean; fallback?: string }) {
  const s = start || '';
  const e = current ? 'Present' : end || '';
  const text = [s, e].filter(Boolean).join(' – ') || fallback;
  if (!text) return null;
  return <span className="paper-dates"> | {text}</span>;
}

export default function ResumePreview({
  resume,
  scale = 1,
  template = 'classic',
  marginDensity = 'normal',
  pageSize = 'A4',
  summaryLabel,
}: {
  resume: ResumeData;
  scale?: number;
  template?: string;
  marginDensity?: 'compact' | 'normal' | 'spacious';
  pageSize?: PageSize;
  summaryLabel?: string;
}) {
  const p = resume.personal;
  const style = templateStyle(template);
  const visible = orderedSections(resume.sectionOrder, style.sectionOrder).filter(
    (k) => !(resume.hiddenSections || []).includes(k as SectionKey)
  );

  const contactBits = [p.location, p.phone, p.email, p.linkedin, p.github, p.portfolio].filter(Boolean);

  const isA4 = (pageSize || 'A4').toUpperCase() === 'A4';
  const margin = marginDensity === 'compact' ? 36 : marginDensity === 'spacious' ? 64 : 54;
  const font = { sans: 'Arial, sans-serif', serif: '"Times New Roman", serif', mono: '"Courier New", monospace' };
  const gap = marginDensity === 'compact' ? 0.8 : marginDensity === 'spacious' ? 1.15 : 1;
  const paperStyle = {
    ...(scale !== 1 ? { zoom: scale } : {}),
    fontFamily: font[style.fontFamily],
    padding: (100 * margin / (isA4 ? 595.28 : 612)) + '%',
    lineHeight: 1.16 + style.lineGap * gap / style.bodySize,
    '--paper-size': style.bodySize,
    '--paper-accent': style.accentColor,
    '--name-size': style.nameSize / style.bodySize + 'em',
    '--heading-size': style.headingSize / style.bodySize + 'em',
    '--section-gap': style.sectionGap * gap * 1.3 + 'em',
    '--tracking': style.tracking / style.headingSize + 'em',
  };

  return (
    <div
      className={`paper template-${template} page-size-${pageSize.toLowerCase()}`}
      data-heading={style.sectionStyle}
      data-header={style.headerStyle}
      style={paperStyle}
    >
      <div className="paper-header">
        <div className="paper-name">{p.fullName || 'Your Name'}</div>
        <div className="muted">{contactBits.join(' | ')}</div>
      </div>

      {visible.map((key) => {
        if (key.startsWith('custom_')) {
          const custom = (resume.customSections || []).find((c) => c.id === key);
          if (!custom || custom.bullets.filter(Boolean).length === 0) return null;
          return (
            <section key={key}>
              <Heading>{custom.title}</Heading>
              <ul style={{ margin: 0, paddingLeft: '1.25em' }}>
                {custom.bullets.filter(Boolean).map((b, i) => (
                  <li key={i} style={{ listStyle: 'disc' }}>{b}</li>
                ))}
              </ul>
            </section>
          );
        }
        switch (key) {
          case 'summary':
            if (!resume.summary?.trim()) return null;
            return (
              <section key={key}>
                <Heading>{summaryLabel ?? SECTION_LABELS[key]}</Heading>
                <p style={{ whiteSpace: 'pre-wrap' }}>{resume.summary}</p>
              </section>
            );
          case 'experience': {
            if (resume.experience.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                {resume.experience.map((e) => (
                  <div key={e.id} style={{ marginBottom: '0.36em' }}>
                    <div>
                      <span className="paper-item-title">{e.title || e.company || 'Role'}</span>
                      <Dates start={e.startDate} end={e.endDate} current={e.current} />
                    </div>
                    {e.title && e.company && (
                      <div className="muted" style={{ fontSize: '0.96em' }}>
                        {e.company}
                        {e.location ? `, ${e.location}` : ''}
                      </div>
                    )}
                    <ul style={{ margin: '0.2em 0 0', paddingLeft: '1.25em' }}>
                      {e.bullets.filter(Boolean).map((b, i) => (
                        <li key={i} style={{ listStyle: 'disc' }}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            );
          }
          case 'projects': {
            if (resume.projects.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                {resume.projects.map((pr) => (
                  <div key={pr.id} style={{ marginBottom: '0.36em' }}>
                    <div className="paper-project">
                      <span className="paper-item-title">{pr.name || 'Project'}</span>
                      {pr.link && <span className="paper-dates"> | {pr.link}</span>}
                    </div>
                    {pr.description && <div className="muted" style={{ fontSize: '0.96em' }}>{pr.description}</div>}
                    {pr.tech && pr.tech.length > 0 && (
                      <div style={{ fontSize: '0.95em', fontStyle: 'italic' }} className="muted">{pr.tech.join(', ')}</div>
                    )}
                    <ul style={{ margin: '0.2em 0 0', paddingLeft: '1.25em' }}>
                      {pr.bullets.filter(Boolean).map((b, i) => (
                        <li key={i} style={{ listStyle: 'disc' }}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            );
          }
          case 'skills': {
            const tech = resume.skills.technical.filter(Boolean);
            const groups = resume.skills.categories?.filter(group => group.items.length) ?? [];
            const grouped = new Set(groups.flatMap(group => group.items.map(item => item.toLowerCase())));
            const soft = resume.skills.soft.filter(item => item && !grouped.has(item.toLowerCase()));
            if (!groups.length && tech.length === 0 && soft.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                {groups.map((group, i) => (
                  <p key={i}><strong>{group.category}:</strong> {group.items.join(', ')}</p>
                ))}
                {!groups.length && tech.length > 0 && (
                  <p>
                    <strong>Technical Skills:</strong> {tech.join(', ')}
                  </p>
                )}
                {soft.length > 0 && (
                  <p>
                    <strong>Soft Skills:</strong> {soft.join(', ')}
                  </p>
                )}
              </section>
            );
          }
          case 'education': {
            if (resume.education.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                {resume.education.map((ed) => (
                  <div key={ed.id} style={{ marginBottom: '0.36em' }}>
                    <div>
                      <span className="paper-item-title">
                        {[ed.degree?.trim(), ed.field?.trim()].filter(Boolean).join(/^in\s/i.test(ed.field?.trim() || '') ? ' ' : ', ') || ed.institution}
                      </span>
                      <Dates start={ed.startDate} end={ed.endDate} fallback={ed.dateDisplay} />
                    </div>
                    <div className="muted" style={{ fontSize: '0.96em' }}>
                      {[ed.degree || ed.field ? ed.institution : null, ed.grade].filter(Boolean).join('  |  ')}
                    </div>
                  </div>
                ))}
              </section>
            );
          }
          case 'certifications': {
            if (resume.certifications.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                <ul style={{ margin: 0, paddingLeft: '1.25em' }}>
                  {resume.certifications.map((c) => (
                    <li key={c.id} style={{ listStyle: 'disc' }}>
                      {[c.name, ...[c.issuer, c.year].filter(v => v && !c.name.toLowerCase().includes(v.toLowerCase()))].filter(Boolean).join(' — ')}
                    </li>
                  ))}
                </ul>
              </section>
            );
          }
          case 'languages': {
            if (resume.languages.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                <p>{resume.languages.map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name)).join(', ')}</p>
              </section>
            );
          }
          case 'achievements': {
            if (resume.achievements.length === 0) return null;
            return (
              <section key={key}>
                <Heading>{SECTION_LABELS[key]}</Heading>
                <ul style={{ margin: 0, paddingLeft: '1.25em' }}>
                  {resume.achievements.filter(Boolean).map((a, i) => (
                    <li key={i} style={{ listStyle: 'disc' }}>{a}</li>
                  ))}
                </ul>
              </section>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
