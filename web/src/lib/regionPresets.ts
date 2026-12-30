import { countries, type TCountryCode } from 'countries-list';
import type { PageSize } from '../types';

// The original sheet index controls the preview CSS, independent of display order.
export const templates = ['classic', 'modern', 'minimal', 'professional', 'technical', 'executive'] as const;
type TemplateId = typeof templates[number];

export interface RegionPreset {
  paperSize: PageSize;
  term: 'Resume' | 'CV';
  summaryLabel: 'Professional Summary' | 'Personal Profile';
  photoGuidance: 'No photo (standard)' | 'Photo optional';
  recommendedTemplates: readonly [TemplateId, TemplateId?];
  sampleLocation: string;
}

const base = {
  paperSize: 'A4',
  term: 'CV',
  summaryLabel: 'Professional Summary',
  photoGuidance: 'No photo (standard)',
} as const;

const regions = {
  us: { ...base, paperSize: 'LETTER', term: 'Resume', recommendedTemplates: ['modern', 'technical'] },
  canada: { ...base, paperSize: 'LETTER', term: 'Resume', recommendedTemplates: ['professional', 'modern'] },
  britishIrish: { ...base, summaryLabel: 'Personal Profile', recommendedTemplates: ['classic', 'professional'] },
  europe: { ...base, photoGuidance: 'Photo optional', recommendedTemplates: ['minimal', 'modern'] },
  dach: { ...base, photoGuidance: 'Photo optional', recommendedTemplates: ['professional', 'minimal'] },
  oceania: { ...base, recommendedTemplates: ['modern', 'classic'] },
  southAsia: { ...base, recommendedTemplates: ['technical', 'professional'] },
  global: { ...base, recommendedTemplates: ['classic', 'minimal'] },
} as const satisfies Record<string, Omit<RegionPreset, 'sampleLocation'>>;

const byCountry: Partial<Record<TCountryCode, keyof typeof regions>> = {
  US: 'us', AS: 'us', GU: 'us', MP: 'us', PR: 'us', UM: 'us', VI: 'us',
  CA: 'canada', GB: 'britishIrish', IE: 'britishIrish',
  DE: 'dach', AT: 'dach', CH: 'dach',
  AU: 'oceania', NZ: 'oceania',
  IN: 'southAsia', BD: 'southAsia', BT: 'southAsia', LK: 'southAsia',
  MV: 'southAsia', NP: 'southAsia', PK: 'southAsia', AF: 'southAsia',
};

const sampleCities: Partial<Record<TCountryCode, string>> = {
  US: 'New York', CA: 'Toronto', IN: 'Bengaluru', AU: 'Sydney', NZ: 'Auckland',
};

export function regionPreset(code: TCountryCode): RegionPreset {
  const country = countries[code];
  const region = byCountry[code] ?? (country.continent === 'EU' ? 'europe' : 'global');
  const city = sampleCities[code] ?? country.capital;
  return {
    ...regions[region],
    sampleLocation: city ? city + ', ' + (code === 'GB' ? 'UK' : code) : country.name,
  };
}

export function orderedTemplates(preset: RegionPreset) {
  const preferred = preset.recommendedTemplates;
  return templates.map((id, styleIndex) => ({
    id, styleIndex, label: id[0].toUpperCase() + id.slice(1),
    recommended: preferred.includes(id),
  })).sort((a, b) => {
    const rank = (id: TemplateId) => preferred.includes(id) ? preferred.indexOf(id) : templates.length;
    return rank(a.id) - rank(b.id);
  });
}
