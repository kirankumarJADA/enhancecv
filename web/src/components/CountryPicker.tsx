import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { countryLabel, filterCountries, popular, type CountryCode } from '../lib/countryOptions';
import './CountryPicker.css';

interface Props {
  value: CountryCode;
  onChange: (country: CountryCode) => void;
}

export default function CountryPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = countryLabel(value);
  const pinned = query.trim() ? [] : popular;
  const options = open ? [...pinned, ...filterCountries(query)] : [];

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector('.country-panel')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (!open || !list.current) return;
    if (active === 0) list.current.scrollTop = 0;
    else document.getElementById(id + active)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, query, id]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function choose(code: CountryCode) {
    onChange(code);
    close();
  }

  return (
    <div className="cv-country" ref={root}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={trigger} type="button" className="input country-trigger"
        aria-expanded={open} aria-label={'Country: ' + selected.name}
        onClick={() => { setQuery(''); setActive(0); setOpen(!open); }}>
        <span className="country-flag" aria-hidden="true">{selected.flag}</span>
        <span className="country-caption">Country</span>
        <span className="country-name">{selected.name}</span>
        <span className="country-code">{value}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="country-panel">
          <label className="country-search">
            <Search size={16} aria-hidden="true" />
            <input autoFocus role="combobox" aria-label="Search countries" placeholder="Search countries"
              autoComplete="off" spellCheck={false} value={query} aria-expanded="true"
              aria-controls={id} aria-autocomplete="list" aria-activedescendant={options.length ? id + active : undefined}
              onChange={event => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Escape') { event.preventDefault(); close(); }
                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (options[active]) choose(options[active]);
                }
                if (options.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                  event.preventDefault();
                  const step = event.key === 'ArrowDown' ? 1 : -1;
                  setActive((active + step + options.length) % options.length);
                }
              }} />
          </label>
          <div className="country-list" ref={list} role="listbox" id={id} aria-label="Countries"
            onMouseDown={event => event.preventDefault()}>
            {options.map((code, index) => {
              const item = countryLabel(code);
              return (
                <div key={index + code} role="presentation">
                  {pinned.length > 0 && index === 0 && <div className="country-heading">Popular</div>}
                  {pinned.length > 0 && index === pinned.length && <div className="country-heading country-divider">All countries A–Z</div>}
                  <div role="option" id={id + index} aria-selected={code === value}
                    data-active={index === active} className="country-option" title={item.currency || undefined} onClick={() => choose(code)}>
                    <span className="country-flag" aria-hidden="true">{item.flag}</span>
                    <span>{item.name}</span>
                    {value === code && <Check size={15} aria-hidden="true" />}
                    <small>{code}</small>
                  </div>
                </div>
              );
            })}
          </div>
          {!options.length && <p role="status">No matching countries</p>}
        </div>
      )}
    </div>
  );
}
