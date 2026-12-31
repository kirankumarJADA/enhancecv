// Shared with the browser. Keep this module free of server dependencies.
export const standardOrder = ['summary', 'skills', 'projects', 'experience', 'education', 'certifications', 'languages', 'achievements'] as const;
type Section = typeof standardOrder[number];
export const categories = ['Modern', 'Classic', 'Tech', 'Graduate', 'Finance', 'Healthcare'] as const;

interface TemplateConfig {
  id: string;
  name: string;
  category: typeof categories[number];
  fontFamily: 'sans' | 'serif' | 'mono';
  headerStyle: 'left' | 'centered' | 'accent-bar';
  sectionStyle: 'underline' | 'dark-band' | 'clean' | 'uppercase-tracked';
  accentColor: `#${string}`;
  density: 'compact' | 'normal' | 'relaxed';
  sectionOrder: readonly Section[];
  description: string;
  bestFor: readonly string[];
}

function first(...keys: Section[]) {
  return [...keys, ...standardOrder.filter(key => !keys.includes(key))];
}

export const templateConfigs = [
  {
    id: 'classic', name: 'Classic', category: 'Classic', fontFamily: 'sans',
    headerStyle: 'left', sectionStyle: 'underline', accentColor: '#1a2233',
    density: 'normal', sectionOrder: standardOrder,
    description: 'Traditional single-column styling for general applications.',
    bestFor: ['general', 'business', 'finance', 'administration'],
  },
  {
    id: 'modern', name: 'Modern', category: 'Modern', fontFamily: 'sans',
    headerStyle: 'accent-bar', sectionStyle: 'uppercase-tracked', accentColor: '#354fc8',
    density: 'normal', sectionOrder: standardOrder,
    description: 'Sapphire accents and spaced headings for product and design roles.',
    bestFor: ['product', 'marketing', 'startup', 'design'],
  },
  {
    id: 'minimal', name: 'Minimal', category: 'Modern', fontFamily: 'sans',
    headerStyle: 'left', sectionStyle: 'clean', accentColor: '#334155',
    density: 'relaxed', sectionOrder: standardOrder,
    description: 'Quiet typography and generous spacing for shorter applications.',
    bestFor: ['graduate', 'entry', 'intern', 'academic'],
  },
  {
    id: 'professional', name: 'Professional', category: 'Classic', fontFamily: 'sans',
    headerStyle: 'left', sectionStyle: 'dark-band', accentColor: '#0f2b46',
    density: 'compact', sectionOrder: standardOrder,
    description: 'High-contrast headings for consulting and operations roles.',
    bestFor: ['consulting', 'operations', 'manager', 'senior'],
  },
  {
    id: 'technical', name: 'Technical', category: 'Tech', fontFamily: 'mono',
    headerStyle: 'left', sectionStyle: 'underline', accentColor: '#14532d',
    density: 'compact', sectionOrder: standardOrder,
    description: 'Monospaced type with skills and projects near the top.',
    bestFor: ['software', 'engineer', 'developer', 'data', 'devops', 'technical'],
  },
  {
    id: 'executive', name: 'Executive', category: 'Classic', fontFamily: 'serif',
    headerStyle: 'centered', sectionStyle: 'uppercase-tracked', accentColor: '#594326',
    density: 'relaxed', sectionOrder: first('summary', 'experience'),
    description: 'Centered serif heading and prominent leadership experience.',
    bestFor: ['director', 'executive', 'head', 'vp', 'leadership'],
  },
  {
    id: 'graduate', name: 'Graduate', category: 'Graduate', fontFamily: 'sans',
    headerStyle: 'accent-bar', sectionStyle: 'underline', accentColor: '#6138a4',
    density: 'normal', sectionOrder: first('education', 'projects', 'summary'),
    description: 'Leads with coursework and projects for early-career applicants.',
    bestFor: ['graduate', 'internship', 'student'],
  },
  {
    id: 'compact', name: 'Compact', category: 'Modern', fontFamily: 'sans',
    headerStyle: 'left', sectionStyle: 'clean', accentColor: '#174968',
    density: 'compact', sectionOrder: first('summary', 'experience', 'skills'),
    description: 'Reduced gaps for concise one-page applications.',
    bestFor: ['concise', 'one page'],
  },
  {
    id: 'legal-finance', name: 'Legal / Finance', category: 'Finance', fontFamily: 'serif',
    headerStyle: 'centered', sectionStyle: 'underline', accentColor: '#202020',
    density: 'normal', sectionOrder: first('summary', 'experience', 'education'),
    description: 'Monochrome rules and a formal centered name.',
    bestFor: ['law', 'finance', 'accounting'],
  },
  {
    id: 'healthcare-public', name: 'Healthcare / Public', category: 'Healthcare', fontFamily: 'sans',
    headerStyle: 'accent-bar', sectionStyle: 'dark-band', accentColor: '#09665f',
    density: 'normal', sectionOrder: first('summary', 'certifications', 'experience'),
    description: 'Places credentials ahead of employment history.',
    bestFor: ['healthcare', 'nursing', 'public service'],
  },
] as const satisfies readonly TemplateConfig[];

export type TemplateId = typeof templateConfigs[number]['id'];
export const templateIds = templateConfigs.map(config => config.id);

export function templateFor(id?: string) {
  return templateConfigs.find(config => config.id === id) ?? templateConfigs[0];
}

export function orderedSections(keys: readonly string[] | undefined, order: readonly string[]) {
  const rank = (key: string) => order.includes(key) ? order.indexOf(key) : order.length;
  return [...new Set(keys?.length ? keys : order)].sort((a, b) => rank(a) - rank(b));
}

const metrics = {
  compact: { nameSize: 19, headingSize: 10, bodySize: 9.5, lineGap: 1, sectionGap: 0.48 },
  normal: { nameSize: 21, headingSize: 10.5, bodySize: 10, lineGap: 1.4, sectionGap: 0.7 },
  relaxed: { nameSize: 23, headingSize: 11, bodySize: 10.5, lineGap: 1.7, sectionGap: 1 },
};

export function templateStyle(id?: string) {
  const config = templateFor(id);
  return {
    ...config, ...metrics[config.density],
    tracking: config.sectionStyle === 'uppercase-tracked' ? 0.85 : 0,
    centered: config.headerStyle === 'centered',
  };
}
