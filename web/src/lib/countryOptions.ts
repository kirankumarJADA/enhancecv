import { countries, getEmojiFlag, type TCountryCode } from 'countries-list';
import type { PageSize } from '../types';

export type CountryCode = TCountryCode;
export const defaultCountry: CountryCode = 'GB';
export const popular: CountryCode[] = ['GB', 'US', 'CA', 'AU', 'IN', 'IE', 'DE'];
const letter = new Set<CountryCode>(['US', 'CA', 'AS', 'GU', 'MP', 'PR', 'UM', 'VI']);

export function paperFor(country: CountryCode): PageSize {
  return letter.has(country) ? 'LETTER' : 'A4';
}

export function isCountry(value: unknown): value is CountryCode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(countries, value);
}

function fold(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

const collator = new Intl.Collator('en', { sensitivity: 'base' });
export const allCountries = (Object.keys(countries) as CountryCode[])
  .sort((a, b) => collator.compare(countries[a].name, countries[b].name));

export function countryLabel(code: CountryCode) {
  return { flag: getEmojiFlag(code), name: countries[code].name, currency: countries[code].currency.join(' / ') };
}

export function filterCountries(input: string): CountryCode[] {
  const query = fold(input);
  if (!query) return allCountries;
  const exact: CountryCode[] = [];
  const partial: CountryCode[] = [];
  for (const code of allCountries) {
    const { name, native, alias } = countries[code];
    const labels = [name, native, ...(alias ?? [])].map(fold);
    if (code === query.toUpperCase()) exact.unshift(code);
    else if (labels.includes(query)) exact.push(code);
    else if (labels.some(label => label.includes(query))) partial.push(code);
  }
  return [...exact, ...partial];
}
