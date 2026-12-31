import { countryLabel, type CountryCode } from '../lib/countryOptions';
import { regionPreset } from '../lib/regionPresets';
import type { PageSize } from '../types';

export default function RegionPill({ country, override }: { country: CountryCode; override?: PageSize }) {
  const preset = regionPreset(country);
  const size = override ?? preset.paperSize;
  const label = countryLabel(country);
  const documentHint = [preset.pageHint, preset.term].filter(Boolean).join(' ');
  const photo = preset.photoGuidance === 'Photo optional' ? 'Photo optional' : 'No photo';
  const hint = [size === 'LETTER' ? 'US Letter' : 'A4', documentHint, photo].join(' · ');
  return (
    <span className="region-pill" role="status" aria-atomic="true" title="Suggested length and photo guidance. Your content stays unchanged.">
      <span className="country-flag" aria-hidden="true">{label.flag}</span>
      <span className="sr-only">{label.name} · {override ? 'Manual paper size' : 'Automatic paper size'} · </span>
      <span key={country} className="region-hint">{hint}</span>
    </span>
  );
}
