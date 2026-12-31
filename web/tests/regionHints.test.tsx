import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import RegionPill from '../src/components/RegionPill';
import { regionPreset, orderedTemplates } from '../src/lib/regionPresets';

it('changes the visible guidance and ranking between A4 countries', () => {
  for (const [country, hint, first] of [
    ['GB', 'A4 · 2-page CV · No photo', 'classic'],
    ['IN', 'A4 · 1–2-page Resume · No photo', 'technical'],
    ['DE', 'A4 · 1–2-page CV · Photo optional', 'professional'],
    ['US', 'US Letter · 1-page Resume · No photo', 'modern'],
  ] as const) {
    expect(renderToStaticMarkup(<RegionPill country={country} />)).toContain(hint);
    const cards = orderedTemplates(regionPreset(country));
    expect(cards).toHaveLength(10);
    expect(cards[0]).toMatchObject({ id: first, recommended: true });
    expect(cards.filter(card => card.recommended)).toHaveLength(2);
  }
});

it('reflects the actual paper size while keeping regional guidance', () => {
  const html = renderToStaticMarkup(<RegionPill country="CA" override="A4" />);
  expect(html).toContain('Manual paper size');
  expect(html).toContain('A4 · 1–2-page Resume · No photo');
  expect(renderToStaticMarkup(<RegionPill country="CA" />)).toContain('US Letter · 1–2-page Resume');
});
