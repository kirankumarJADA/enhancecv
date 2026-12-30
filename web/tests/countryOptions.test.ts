import { describe, expect, it } from 'vitest';
import { countries } from 'countries-list';
import { allCountries, countryLabel, filterCountries, isCountry, paperFor, popular } from '../src/lib/countryOptions';

describe('local country picker', () => {
  it('includes the full sorted list as well as pinned shortcuts', () => {
    expect(popular).toEqual(['GB', 'US', 'CA', 'AU', 'IN', 'IE', 'DE']);
    expect(new Set(allCountries)).toEqual(new Set(Object.keys(countries)));
    const names = allCountries.map(code => countryLabel(code).name);
    expect(names).toEqual([...names].sort(new Intl.Collator('en', { sensitivity: 'base' }).compare));
    expect(countryLabel('GB')).toEqual({ flag: '🇬🇧', name: 'United Kingdom', currency: 'GBP' });
  });
  it('finds countries by name, alias, native name or exact code', () => {
    expect(filterCountries(' Nigeria ')).toEqual(['NG']);
    expect(filterCountries('france')).toEqual(['FR']);
    expect(filterCountries('SINGA')).toEqual(['SG']);
    expect(filterCountries('UK')[0]).toBe('GB');
    expect(filterCountries('United States')[0]).toBe('US');
    expect(filterCountries('Deutschland')).toContain('DE');
    expect(filterCountries('IN')[0]).toBe('IN');
    expect(filterCountries('not-a-country')).toEqual([]);
    expect(isCountry('constructor')).toBe(false);
  });
  it('uses Letter only in the US, Canada and US territories', () => {
    expect(allCountries.filter(code => paperFor(code) === 'LETTER').sort())
      .toEqual(['AS', 'CA', 'GU', 'MP', 'PR', 'UM', 'US', 'VI']);
    expect(paperFor('GB')).toBe('A4');
    expect(paperFor('IN')).toBe('A4');
  });
});
