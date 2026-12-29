import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleCheck,
  ScanLine,
  Sparkles,
  Plus,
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
    <div
      className="example"
      aria-label="Illustrative CV and example ATS score"
      role="img"
    >
      <div className="sheet" data-template={styleIndex}>
        <h3>Olivia Bennett</h3>
        <strong>Product Designer</strong>
        <p>
          London, UK &nbsp; • &nbsp; LinkedIn &nbsp; • &nbsp;
          Portfolio
        </p>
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
      <div className="score float">
        <div>92</div>
        <span>
          ATS score<small>Excellent</small>
        </span>
      </div>
      <div className="match float">
        <CircleCheck fill="#087a58" color="white" /> Keywords matched
      </div>
      <svg
        className="flourish"
        viewBox="0 0 100 94"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 7Q1 56 36 57C68 58 59 22 40 37S51 83 93 73L76 64M93 73L80 88" />
      </svg>
      <Sparkles className="stars" size={46} strokeWidth={1.5} />
    </div>
  );
}

export default function Landing() {
  const [privacy, setPrivacy] = useState(false);
  const [selected, select] = useState(0);
  return (
    <>
      <Navbar />
      <main className="home">
        <section className="intro" id="preview">
          <div className="wrap">
            <div>
              <div className="eyeline">
                <Sparkles size={17} /> AI-powered CV builder
              </div>
              <h1>
                Build a CV that
                <br />
                <em>stands out.</em>
              </h1>
              <p>
                Create a professional CV, check your ATS score, and tailor your
                experience to the job you want.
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
                <Check /> Free to use <Check /> No sign-up required
              </div>
            </div>
            <Example styleIndex={0} />
          </div>
        </section>
        <section className="wrap block-space" id="how">
          <h2>Your career toolkit</h2>
          <div className="tool-list">
            {careerTools.map(({ name, detail, path, icon: Icon }) => (
              <Link key={name} to={path}>
                <ArrowUpRight className="float-right" size={19} />
                <Icon size={29} strokeWidth={1.7} />
                <h3>{name}</h3>
                {detail}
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
            <Example key={selected} styleIndex={selected} />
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
              'It estimates how easily an applicant tracking system can read your CV and how well it fits the role. Employers use different criteria, so the score cannot predict a hiring decision.',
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
