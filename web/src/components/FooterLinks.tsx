import { Link } from 'react-router-dom';

export default function FooterLinks({ openPrivacy }: { openPrivacy: () => void }) {
  return (
    <nav aria-label="Privacy and terms" className="flex flex-wrap items-center justify-center gap-x-4 text-xs font-semibold text-slate-600">
      <button type="button" onClick={openPrivacy} className="py-3 hover:underline">Data privacy</button>
      <Link className="py-3 hover:underline" to="/privacy">Privacy Policy</Link>
      <Link className="py-3 hover:underline" to="/terms">Terms</Link>
    </nav>
  );
}
