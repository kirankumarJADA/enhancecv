import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import { careerTools } from '../data/careerTools';
import { Logo } from './ui';
import DataPrivacyModal from './DataPrivacyModal';

interface NavbarProps {
  onOpenPrivacy?: () => void;
  ctaText?: string;
  ctaLink?: string;
}

export default function Navbar({
  onOpenPrivacy,
  ctaText = 'Get started',
  ctaLink = '/builder',
}: NavbarProps) {
  const [open, setOpen] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);
  const activeTool = careerTools.find(
    (tool) =>
      location.pathname === tool.path ||
      location.pathname.startsWith(tool.path + '/'),
  );
  const privacyButton = (
    <button
      onClick={() => {
        setOpen(false);
        if (onOpenPrivacy) onOpenPrivacy();
        else setPrivacy(true);
      }}
    >
      Data privacy
    </button>
  );
  return (
    <>
      <header className="site-head">
        <div className="wrap flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <nav
            ref={nav}
            aria-label="Career tools"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && open) {
                setOpen(false);
                trigger.current?.focus();
              }
            }}
          >
            <button
              ref={trigger}
              aria-label="All tools"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              <span className="hidden md:flex gap-1 items-center">
                {activeTool?.name || 'All tools'} <ChevronDown size={16} />
              </span>
              <span className="md:hidden">{open ? <X /> : <Menu />}</span>
            </button>
            {open && (
              <div className="tool-menu">
                {careerTools.map(({ name, path, icon: Icon }) => (
                  <Link
                    key={path}
                    to={path}
                    aria-current={
                      path === activeTool?.path ? 'page' : undefined
                    }
                  >
                    <Icon size={19} />
                    {name}
                  </Link>
                ))}
                <div className="md:hidden">{privacyButton}</div>
              </div>
            )}
            <div className="hidden md:flex items-center gap-8">
              <Link
                to="/jobs"
                aria-current={
                  location.pathname === '/jobs' ? 'page' : undefined
                }
              >
                Find jobs
              </Link>
              <Link
                to="/applications"
                aria-current={
                  location.pathname === '/applications' ? 'page' : undefined
                }
              >
                Job tracker
              </Link>
              {privacyButton}
            </div>
          </nav>
          <Link className="action" to={ctaLink}>
            {ctaText}
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </header>
      <DataPrivacyModal isOpen={privacy} onClose={() => setPrivacy(false)} />
    </>
  );
}
