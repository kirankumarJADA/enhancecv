import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/ui';
import DataPrivacyModal from '../components/DataPrivacyModal';
import FooterLinks from '../components/FooterLinks';

const pages = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'Curevo AI saves drafts locally and uses a server for features that need it.',
    sections: [
      ['In your browser', 'CV drafts, saved jobs, applications and interview practice records can be stored in this browser. Anyone with access to the same browser profile may be able to see them.'],
      ['On our server', 'When you upload a CV, request an ATS check or export a PDF, Curevo sends your file or CV content to our server to complete that request.'],
      ['External services', 'AI features may send relevant CV text, job descriptions or interview answers to an AI provider. Search features can send queries or public profile links to search providers. If you request an email, a delivery provider processes your email address and the message content.'],
      ['Your controls', 'Open Data privacy below to export a backup, restore it or erase saved browser data. Clearing browser data does not delete downloaded files, sent emails or information already shared with providers.'],
    ],
  },
  terms: {
    title: 'Terms of Use',
    intro: 'Use Curevo AI to prepare applications, review your CV and practise interviews.',
    sections: [
      ['Your content', 'Only upload material you have permission to use. Leave out confidential information and personal details that are unnecessary for your application.'],
      ['Review before sharing', 'AI suggestions can contain mistakes. Check dates, qualifications, achievements and contact information before sending your CV. Only include claims you can support.'],
      ['Scores and recommendations', 'ATS and job match scores are estimates based on Curevo’s checks. Employers use their own criteria. A score cannot guarantee an interview or job offer.'],
      ['Responsible use', 'Respect other people’s privacy. Do not impersonate others, send spam or try to bypass service limits. Keep a backup of important drafts before clearing your browser data.'],
    ],
  },
};

export default function Policy({ page }: { page: keyof typeof pages }) {
  const [open, setOpen] = useState(false);
  const { title, intro, sections } = pages[page];
  useEffect(() => {
    const previous = document.title;
    document.title = title + ' · Curevo AI';
    return () => { document.title = previous; };
  }, [title]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-3xl px-6 sm:px-10">
        <header className="flex items-center justify-between border-b py-6">
          <Link to="/" aria-label="Curevo AI home"><Logo /></Link>
          <Link to="/" className="text-sm font-semibold text-blue-700 hover:underline">Back to home</Link>
        </header>
        <main className="py-12 sm:py-16">
          <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">{intro}</p>
          {sections.map(([heading, body]) => (
            <section className="mt-8" key={heading}>
              <h2 className="text-lg font-bold">{heading}</h2>
              <p className="mt-2 leading-7 text-slate-600">{body}</p>
            </section>
          ))}
        </main>
        <footer className="border-t py-5"><FooterLinks openPrivacy={() => setOpen(true)} /></footer>
      </div>
      <DataPrivacyModal isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}
