import { countryLabel, type CountryCode } from '../lib/countryOptions';
import { regionPreset } from '../lib/regionPresets';
import type { PageSize } from '../types';

export default function RegionPill({ country, override }: { country: CountryCode; override?: PageSize }) {
  const preset = regionPreset(country);
  const size = override ?? preset.paperSize;
  return (
    <span className="region-pill" role="status" aria-atomic="true">
      <span className="country-flag" aria-hidden="true">{countryLabel(country).flag}</span>
      <span className="sr-only">{countryLabel(country).name} </span>
      {size === 'LETTER' ? 'US Letter' : 'A4'}{override && ' (manual)'} · {preset.term} · {preset.photoGuidance === 'Photo optional' ? 'Photo optional' : 'No photo'}
    </span>
  );
}
