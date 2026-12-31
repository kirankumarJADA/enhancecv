import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { templateConfigs, standardOrder, orderedSections } from '../../server/src/lib/templateConfigs';
import ResumePreview from '../src/components/ResumePreview';
import { SAMPLE_CV } from '../src/data/sampleCv';

describe('shared CV designs', () => {
  it('exposes ten unique templates with complete section orders', () => {
    expect(new Set(templateConfigs.map(t => t.id)).size).toBe(10);
    for (const config of templateConfigs) {
      expect([...config.sectionOrder].sort()).toEqual([...standardOrder].sort());
      expect(config.accentColor).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('preserves custom sections, suppresses duplicates and leaves the draft unchanged', () => {
    const original = ['custom_a', 'experience', 'education', 'experience'];
    expect(orderedSections(original, ['education', 'experience'])).toEqual(['education', 'experience', 'custom_a']);
    expect(original).toEqual(['custom_a', 'experience', 'education', 'experience']);
  });

  for (const config of templateConfigs) {
    it('renders the registry style and order for ' + config.name, () => {
      const html = renderToStaticMarkup(<ResumePreview resume={SAMPLE_CV} template={config.id} />);
      expect(html).toContain('data-header="' + config.headerStyle + '"');
      expect(html).toContain('data-heading="' + config.sectionStyle + '"');
      expect(html).toContain(config.accentColor);
      const education = html.indexOf('>Education<');
      const experience = html.indexOf('>Professional Experience<');
      expect(education).toBeGreaterThan(0);
      expect(experience).toBeGreaterThan(0);
      expect(education < experience).toBe(config.id === 'graduate');
    });
  }
});
