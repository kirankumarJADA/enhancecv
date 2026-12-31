import { describe, expect, it } from 'vitest';
import { allCountries } from '../src/lib/countryOptions';
import { orderedTemplates, regionPreset, templates } from '../src/lib/regionPresets';

describe('country presets', () => {
  it('keeps every original design and name when ranking templates', () => {
    for (const code of allCountries) {
      const preset = regionPreset(code);
      const ordered = orderedTemplates(preset);
      expect(preset.sampleLocation.trim()).toBeTruthy();
      expect(ordered.map(t => t.id).sort()).toEqual([...templates].sort());
      expect(ordered.filter(t => t.recommended).map(t => t.id)).toEqual(preset.recommendedTemplates);
      expect(ordered.slice(0, preset.recommendedTemplates.length).every(t => t.recommended)).toBe(true);
      expect(ordered.find(t => t.id === 'legal-finance')?.label).toBe('Legal / Finance');
    }
  });

  it('uses local hints for countries within and outside the main regions', () => {
    expect(regionPreset('US')).toMatchObject({ sampleLocation: 'New York, US', term: 'Resume', paperSize: 'LETTER' });
    expect(regionPreset('CA')).toMatchObject({ sampleLocation: 'Toronto, CA', term: 'Resume' });
    expect(regionPreset('GB')).toMatchObject({ sampleLocation: 'London, UK', summaryLabel: 'Personal Profile', term: 'CV' });
    expect(regionPreset('IE').sampleLocation).toBe('Dublin, IE');
    expect(regionPreset('DE')).toMatchObject({ sampleLocation: 'Berlin, DE', photoGuidance: 'Photo optional' });
    expect(regionPreset('IN').sampleLocation).toBe('Bengaluru, IN');
    expect(regionPreset('NZ').paperSize).toBe('A4');
    expect(regionPreset('NG').sampleLocation).toBe('Abuja, NG');
  });
});
