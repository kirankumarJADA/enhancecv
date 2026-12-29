import { useEffect, useRef, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import './ResumeProgress.css';

type Props = { mode: 'improve' | 'create' | 'ats'; stage: number; title: string };

function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span role="timer" className="tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} elapsed</span>;
}

export default function ResumeProgress({mode, stage, title}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.scrollIntoView({block: 'nearest'});
  }, []);
  const steps = mode === 'ats' ? ['Analyze CV', 'Show scores']
    : mode === 'create' ? ['Draft CV', 'Preview']
    : ['Read CV', 'Refine writing', 'Preview'];
  const current = mode === 'improve' ? stage - 1 : 0;
  const detail = mode === 'ats' ? 'Checking formatting, keywords and structure.'
    : mode === 'create' ? 'Turning your details into a first draft.'
    : stage === 1 ? 'Finding your experience, education and skills.'
    : stage === 2 ? 'Refining your wording and checking it against the facts in your CV.'
    : 'Putting your edits and ATS results together.';
  return (
    <div className="cv-progress" ref={panel}>
      <div className="cv-art" aria-hidden="true">
        <div className="cv-paper">
          <div className="cv-avatar" />
          <div className="cv-writing">
            {[64,87,72,48,91,68].map((width,i) => <i key={width} style={{width:width+'%',animationDelay:i*150+'ms'}} />)}
          </div>
          <div className="cv-beam"/>
        </div>
        <Sparkles className="cv-sparks" size={30} />
        <div className="cv-tick"><Check size={19} strokeWidth={3}/></div>
      </div>
      <div role="status" aria-atomic="true">
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
      <ol>
        {steps.map((step,i) => (
          <li key={step} aria-current={i === current ? 'step' : undefined} data-done={i < current}>
            <span>{i < current ? <Check size={15} strokeWidth={3}/> : i+1}</span>
            {step}
          </li>
        ))}
      </ol>
      <footer><span>Keep this tab open</span><Elapsed/></footer>
    </div>
  );
}
