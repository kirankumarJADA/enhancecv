import PDFDocument from 'pdfkit';
import { readPdfLayout } from '../src/engine/extraction/pdfText';
import { describe, expect, it } from 'vitest';
import { splitSections } from '../src/engine/extraction/sections';
import { parseSkills, parseProjects, parseCertifications } from '../src/engine/extraction/fields';
import { checkItemRewrite } from '../src/ai/resumeAgent';
import type { ResumeData } from '../src/types';

describe('structured resume imports', () => {
  it('preserves aligned skill rows, slash names and grouped options', () => {
    const sections = splitSections([
      { text: 'SKILLS' },
      { text: 'Languages', y: 500 },
      { text: 'Python, Java, Bash/Shell', y: 500 },
      { text: 'Cloud & DevOps Docker, GitHub Actions CI/CD, Kubernetes (HPA, Ingress, Secrets)' },
    ]);
    expect(parseSkills(sections, '', []).categories).toEqual([
      { category: 'Languages', items: ['Python', 'Java', 'Bash/Shell'] },
      { category: 'Cloud & DevOps', items: ['Docker', 'GitHub Actions CI/CD', 'Kubernetes (HPA, Ingress, Secrets)'] },
    ]);
  });

  it('separates project titles from action bullets and joins wrapped certificates', () => {
    const sections = splitSections(['PROJECTS', '• Event Stream. Distributed ingestion.',
      '• Automated CI/CD Pipeline. Five steps.', '• Automated deployment. Saved time.',
      'CERTIFICATIONS & INTERESTS', 'Certs: Cloud Foundations; Data', 'Analysis (2024); Testing',
      'Interests: Climbing'].map(text => ({ text })));
    expect(parseProjects(sections).map(p => p.name)).toEqual(['Event Stream', 'Automated CI/CD Pipeline']);
    expect(parseCertifications(sections).map(c => c.name)).toEqual(['Cloud Foundations', 'Data Analysis (2024)', 'Testing']);
  });

  it('rejects a project technology imported into an unrelated role', () => {
    const master = { experience: [{ id: 'job', bullets: ['Deployed Java applications on AWS.'] }],
      projects: [{ id: 'project', name: 'CI/CD pipeline', bullets: ['Used GitHub Actions.'] }] } as ResumeData;
    expect(checkItemRewrite('Deployed Java applications using GitHub Actions CI/CD.', master, 'job').ok).toBe(false);
    expect(checkItemRewrite('Deployed Java applications on AWS.', master, 'job').ok).toBe(true);
  });
});

it('matches identical printed usernames to the corresponding PDF link rectangles', async () => {
  const doc = new PDFDocument();
  const chunks: Buffer[] = [];
  const complete = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  doc.text('studio-user', 60, 50, {link: 'https://github.com/studio-user'});
  doc.text('studio-user', 260, 50, {link: 'https://linkedin.com/in/studio-user'});
  doc.text('studio-user', 60, 85);
  doc.end();
  const {lines} = await readPdfLayout(await complete);
  const text = lines.map(line => line.text);
  expect(text).toContain('https://github.com/studio-user');
  expect(text).toContain('https://linkedin.com/in/studio-user');
  expect(text).toContain('studio-user');
});
