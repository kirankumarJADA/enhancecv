import { countries, type TCountryCode } from 'countries-list';
import type { PageSize } from '../types';

import { templateConfigs, templateIds, type TemplateId } from '../../../server/src/lib/templateConfigs';

export const templates = templateIds;

export interface RegionPreset {
  paperSize: PageSize;
  term: 'Resume' | 'CV';
  pageHint?: '1-page' | '2-page' | '1–2-page';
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
  us: { ...base, pageHint: '1-page', paperSize: 'LETTER', term: 'Resume', recommendedTemplates: ['modern', 'compact'] },
  canada: { ...base, pageHint: '1–2-page', paperSize: 'LETTER', term: 'Resume', recommendedTemplates: ['professional', 'compact'] },
  britishIrish: { ...base, pageHint: '2-page', summaryLabel: 'Personal Profile', recommendedTemplates: ['classic', 'professional'] },
  europe: { ...base, photoGuidance: 'Photo optional', recommendedTemplates: ['minimal', 'modern'] },
  dach: { ...base, pageHint: '1–2-page', photoGuidance: 'Photo optional', recommendedTemplates: ['professional', 'minimal'] },
  oceania: { ...base, recommendedTemplates: ['modern', 'classic'] },
  india: { ...base, term: 'Resume', pageHint: '1–2-page', recommendedTemplates: ['technical', 'professional'] },
  southAsia: { ...base, recommendedTemplates: ['technical', 'professional'] },
  global: { ...base, recommendedTemplates: ['classic', 'minimal'] },
} as const satisfies Record<string, Omit<RegionPreset, 'sampleLocation'>>;

const byCountry: Partial<Record<TCountryCode, keyof typeof regions>> = {
  US: 'us', AS: 'us', GU: 'us', MP: 'us', PR: 'us', UM: 'us', VI: 'us',
  CA: 'canada', GB: 'britishIrish', IE: 'britishIrish',
  DE: 'dach', AT: 'dach', CH: 'dach',
  AU: 'oceania', NZ: 'oceania',
  IN: 'india', BD: 'southAsia', BT: 'southAsia', LK: 'southAsia',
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
  const rank = (id: TemplateId) => preferred.includes(id) ? preferred.indexOf(id) : templates.length;
  return templateConfigs.map(({id, name, category}) => ({
    id, category, label: name,
    recommended: preferred.includes(id),
  })).sort((a, b) => rank(a.id) - rank(b.id));
}
