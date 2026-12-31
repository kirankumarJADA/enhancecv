import { categories, type TemplateId } from '../../../server/src/lib/templateConfigs';
import ResumePreview from '../components/ResumePreview';
import type { ResumeData } from '../types';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  ArrowUpRight,
  ScanLine,
  Plus,
  ZoomIn,
  X,
} from 'lucide-react';
import RegionPill from '../components/RegionPill';
import { orderedTemplates, regionPreset, type RegionPreset } from '../lib/regionPresets';
import CountryPicker from '../components/CountryPicker';
import { preferredCountry, rememberCountry } from '../lib/draftStorage';
import { useAuth } from '../state/AuthContext';
import type { CountryCode } from '../lib/countryOptions';
import Navbar from '../components/Navbar';
import { Logo } from '../components/ui';
import { careerTools } from '../data/careerTools';
import FooterLinks from '../components/FooterLinks';
import DataPrivacyModal from '../components/DataPrivacyModal';

const sample: ResumeData = {
  personal: { fullName: 'Olivia Bennett', location: '', email: 'olivia@example.com', phone: '', portfolio: 'olivia.example.com' },
  summary: 'Product designer with five years of experience making digital services easier to use for people with disabilities.',
  skills: { technical: ['Figma', 'Prototyping', 'User research', 'Accessibility testing'], soft: [] },
  experience: [{
    id: 'job', title: 'Senior Product Designer', company: 'Forma Studio',
    startDate: '2023', endDate: '', current: true,
    bullets: ['Redesigned onboarding across web and mobile, increasing activation by 32%.',
      'Built a design system used by six product teams.'],
  }, {
    id: 'previous', title: 'Product Designer', company: 'Fieldwork Labs',
    startDate: '2019', endDate: '2023', current: false,
    bullets: ['Tested payment flows with 24 customers and reduced abandoned checkouts by 16%.'],
  }],
  education: [{ id: 'degree', degree: 'BA Graphic Design', institution: 'College of Art and Design', startDate: '2015', endDate: '2019' }],
  projects: [{ id: 'project', name: 'Accessible booking service', bullets: ['Worked with patients to simplify appointment scheduling at three community clinics.'] }],
  certifications: [{ id: 'cert', name: 'Certified Professional in Accessibility Core Competencies', issuer: 'IAAP', year: '2024' }],
  languages: [], achievements: [], customSections: [], sectionOrder: [], hiddenSections: [],
};

function Example({ id, preset }: { id: TemplateId; preset: RegionPreset }) {
  return (
    <ResumePreview template={id} pageSize={preset.paperSize} summaryLabel={preset.summaryLabel}
      resume={{ ...sample, personal: { ...sample.personal, location: preset.sampleLocation } }} />
  );
}

function RewriteDemo() {
  const [edited, setEdited] = useState(true);
  return (
    <div
      className="rewrite-demo"
      data-ui=""
      role="group"
      aria-label="Sample CV rewrite"
    >
      <div className="rewrite-switch">
        <button aria-pressed={!edited} onClick={() => setEdited(false)}>
          Original
        </button>
        <button aria-pressed={edited} onClick={() => setEdited(true)}>
          <Sparkles size={16} /> AI edit
        </button>
      </div>
      <div className="rewrite-page">
        <div className="rewrite-name">
          <span aria-hidden="true">OB</span>
          <div>
            <strong>Olivia Bennett</strong>Product Designer
          </div>
        </div>
        <h3>Experience</h3>
        <div className="rewrite-job">
          <b>Forma Studio</b>
          <span>2023 – Present</span>
        </div>
        <div aria-live="polite">
          <p key={String(edited)}>
            {edited ? (
              <>
                Redesigned onboarding for web and mobile,{' '}
                <mark>increasing activation by 32%.</mark>
              </>
            ) : (
              <>
                I worked on redesigning onboarding on web and mobile and
                activation went up by 32%.
              </>
            )}
          </p>
        </div>
        <p>Built a design system for six product teams.</p>
      </div>
      <div className="rewrite-note">
        <Sparkles size={20} />
        <div>
          <b>{edited ? 'AI suggestion applied' : 'Writing suggestion'}</b>
          <span>
            {edited
              ? 'The new line leads with the action and keeps the original result.'
              : 'Start with “Redesigned” and connect the work to its result.'}
          </span>
        </div>
      </div>
    </div>
  );
}
export default function Landing() {
  const { user } = useAuth();
  const [choice, setChoice] = useState<{ owner?: string; country: CountryCode }>();
  const country = choice && choice.owner === user?.id ? choice.country : preferredCountry(user?.id);
  const preset = regionPreset(country);
  const [filter, setFilter] = useState('All');
  const templates = orderedTemplates(preset).filter(t => filter === 'All' || t.category === filter);
  function chooseCountry(country: CountryCode) {
    setChoice({ owner: user?.id, country });
    rememberCountry(country, user?.id);
  }
  const picker = <CountryPicker value={country} onChange={chooseCountry} />;
  const gallery = useRef<HTMLDivElement>(null);
  function stepGallery(direction: number) {
    const list = gallery.current;
    if (!list || list.children.length < 2) return;
    const step =
      list.children[1].getBoundingClientRect().left -
      list.children[0].getBoundingClientRect().left;
    const last = list.scrollWidth - list.clientWidth;
    const left =
      direction === 1 && list.scrollLeft >= last - 1
        ? 0
        : direction === -1 && list.scrollLeft <= 1
          ? last
          : list.scrollLeft + direction * step;
    list.scrollTo({
      left,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  const preview = useRef<HTMLDialogElement>(null);
  const [privacy, setPrivacy] = useState(false);
  const [selected, select] = useState<TemplateId>('classic');
  return (
    <>
      <Navbar countryPicker={picker} />
      <main className="home">
        <section className="intro" id="preview">
          <div className="wrap">
            <div>
              <h1>
                A better {preset.term},
                <br />
                <em>line by line.</em>
              </h1>
              <p>
                Write a {preset.term} with AI, tailor it to a job, and check your ATS score
                before you download your PDF.
              </p>
              <div className="actions">
                <Link className="action" to="/builder?mode=create">
                  Build my {preset.term} <ArrowRight size={19} />
                </Link>
                <Link className="action secondary" to="/builder?mode=ats">
                  <ScanLine size={20} /> Check ATS score
                </Link>
              </div>
              <div className="assurances">
                <span>
                  <Check size={16} />
                  Free to use
                </span>
                <span>
                  <Check size={16} />
                  No sign-up required
                </span>
              </div>
            </div>
            <RewriteDemo />
          </div>
        </section>
        <section className="templates wrap block-space" id="templates">
          <div className="gallery-heading">
            <h2>Choose your template</h2>
            <div className="gallery-country">{picker}</div>
            {templates.length > 1 && <div className="gallery-arrows">
              <button
                aria-label="Previous template"
                onClick={() => stepGallery(-1)}
              >
                <ArrowLeft size={20} />
              </button>
              <button aria-label="Next template" onClick={() => stepGallery(1)}>
                <ArrowRight size={20} />
              </button>
            </div>}
          </div>
          <div className="template-tools">
            <div className="template-filters" role="group" aria-label="Filter templates">
              {['All', ...categories].map(category => (
                <button key={category} type="button" aria-pressed={filter === category}
                  onClick={() => setFilter(category)}>{category}</button>
              ))}
            </div>
            <RegionPill country={country} />
          </div>
          <div key={country + filter} className="template-gallery" ref={gallery}>
            {templates.map(({ id, label: name, recommended }) => (
              <article key={name}>
                <div className="template-thumbnail">
                  <div aria-hidden="true">
                    <Example id={id} preset={preset} />
                  </div>
                  {recommended && <span className="template-badge"><Check size={13} /> Recommended</span>}
                  <button
                    className="open-sample"
                    aria-label={'Enlarge ' + name + ' sample'}
                    onClick={() => {
                      select(id);
                      preview.current?.showModal();
                    }}
                  >
                    <ZoomIn size={19} />
                  </button>
                </div>
                <Link
                  to={'/builder?mode=create&template=' + id}
                >
                  <strong>{name}</strong>
                  <span>
                    Use template <ArrowRight size={16} />
                  </span>
                </Link>
              </article>
            ))}
          </div>
          <dialog
            className="sample-dialog"
            ref={preview}
            aria-label={selected + ' sample ' + preset.term}
          >
            <form method="dialog">
              <button>
                <X size={18} /> Close preview
              </button>
            </form>
            <Example id={selected} preset={preset} />
          </dialog>
        </section>
        <section className="wrap block-space" id="how">
          <h2>Tools for your job search</h2>
          <div className="tool-list">
            {careerTools.map(({ name, detail, path, icon: Icon }) => (
              <Link key={name} to={path}>
                <ArrowUpRight className="float-right" size={19} />
                <Icon size={29} strokeWidth={1.7} />
                <h3>{name}</h3>
                <p>{detail}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="wrap block-space" id="truth">
          <h2 id="faq">Common questions</h2>
          {[
            [
              'How do I improve an existing CV?',
              'Open CV tailor and upload your CV. Add the job description so you can compare the suggested wording with the role. Review each claim before exporting.',
            ],
            [
              'What does the ATS score mean?',
              'Curevo checks your CV for readability, structure and measurable results. Job match is scored separately. Employers use different criteria, so the score cannot predict a hiring decision.',
            ],
            [
              'Can I try it without my own CV?',
              'Yes. Open the sample CV below to explore the editor with fictional details.',
            ],
            [
              'Where is my work saved?',
              'Drafts can stay in this browser. Some features send your content to a server for processing. Open Data privacy to review your options on a shared device.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
          <Link
            className="inline-block mt-6 underline"
            to="/builder?sample=true"
          >
            Try a sample CV
          </Link>
        </section>
      </main>
      <footer className="wrap flex flex-col lg:flex-row items-center gap-4 justify-between py-8 border-t">
        <Logo />
        <span className="text-center text-xs text-slate-600">Curevo AI · Free ATS & CV toolkit · Made for job seekers</span>
        <FooterLinks openPrivacy={() => setPrivacy(true)} />
      </footer>
      <DataPrivacyModal isOpen={privacy} onClose={() => setPrivacy(false)} />
    </>
  );
}
