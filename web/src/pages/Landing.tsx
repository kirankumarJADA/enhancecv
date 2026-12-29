import Typewriter from '../components/Typewriter';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ScanLine,
  Plus,
  ZoomIn,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { Logo } from '../components/ui';
import { careerTools } from '../data/careerTools';
import DataPrivacyModal from '../components/DataPrivacyModal';

const templates = [
  'Classic',
  'Modern',
  'Minimal',
  'Professional',
  'Technical',
  'Executive',
];

function Example({ styleIndex }: { styleIndex: number }) {
  return (
    <div className="example" data-ui="">
      <div className="sheet" data-template={styleIndex}>
        <h3>Olivia Bennett</h3>
        <strong>Product Designer</strong>
        <p>London, UK &nbsp; • &nbsp; LinkedIn &nbsp; • &nbsp; Portfolio</p>
        <h4>Profile</h4>
        Product designer with 5 years of experience creating accessible digital
        experiences for fast-growing teams.
        <h4>Experience</h4>
        <b>Senior Product Designer</b>
        <small>2023 – Present</small>
        <p>Forma Studio</p>
        <ul>
          <li>
            Redesigned onboarding, <mark>increasing activation by 32%</mark>{' '}
            across web and mobile.
          </li>
          <li>Built a design system used by 6 product teams.</li>
        </ul>
        <h4>Skills</h4>
        Figma &nbsp; / &nbsp; User research &nbsp; / &nbsp; Prototyping
        <h4>Education</h4>
        <b>BA Graphic Design</b>
        <small>2015 – 2019</small>
      </div>
    </div>
  );
}

export default function Landing() {
  const preview = useRef<HTMLDialogElement>(null);
  const [privacy, setPrivacy] = useState(false);
  const [selected, select] = useState(0);
  return (
    <>
      <Navbar />
      <main className="home">
        <section className="intro" id="preview">
          <div className="wrap">
            <div>
              <h1>
                Your career,
                <br />
                <em>well written.</em>
              </h1>
              <p>
                Turn your experience into a polished CV with AI. Tailor it to a
                job, check your ATS score, and download a PDF.
              </p>
              <div className="actions">
                <Link className="action" to="/builder?mode=create">
                  Build my CV <ArrowRight size={19} />
                </Link>
                <Link className="action secondary" to="/builder?mode=ats">
                  <ScanLine size={20} /> Check ATS score
                </Link>
              </div>
              <div className="assurances">
                Free to use · No sign-up required
              </div>
            </div>
            <Typewriter />
          </div>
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
        <section className="templates" id="templates">
          <div className="wrap block-space template-layout">
            <div>
              <h2>Choose a CV template</h2>
              <div className="flex flex-wrap gap-3 my-6">
                {templates.map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={selected === i}
                    onClick={() => select(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <Link
                className="action"
                to={
                  '/builder?mode=create&template=' +
                  templates[selected].toLowerCase()
                }
              >
                Use {templates[selected]} <ArrowRight size={18} />
              </Link>
            </div>
            <div className="template-sample">
              <Example key={selected} styleIndex={selected} />
              <button
                className="open-sample"
                onClick={() => preview.current?.showModal()}
              >
                <ZoomIn size={18} /> Enlarge sample
              </button>
            </div>
            <dialog
              className="sample-dialog"
              ref={preview}
              aria-label={templates[selected] + ' sample CV'}
            >
              <form method="dialog">
                <button>
                  <X size={18} /> Close preview
                </button>
              </form>
              <Example styleIndex={selected} />
            </dialog>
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
      <footer className="wrap flex justify-between py-8 border-t">
        <Logo />
        <button onClick={() => setPrivacy(true)}>Data privacy</button>
      </footer>
      <DataPrivacyModal isOpen={privacy} onClose={() => setPrivacy(false)} />
    </>
  );
}
