import type { ResumeData } from '../types';

// Resolve a suggestion by original text, never by the position of a filtered finding.
// Repeated wording is ambiguous and must be edited in the full CV editor.
export function findStatement(cv: ResumeData, original: string) {
  const matches: Array<(text: string) => void> = [];
  const matchList = (items: string[]) =>
    items.forEach((value, index) => {
      if (value.trim() === original)
        matches.push((text) => {
          items[index] = text;
        });
    });
  cv.experience.forEach((role) => matchList(role.bullets));
  cv.projects.forEach((project) => {
    if (project.description?.trim() === original)
      matches.push((text) => {
        project.description = text;
      });
    matchList(project.bullets);
  });
  matchList(cv.achievements ?? []);
  cv.customSections?.forEach((section) => matchList(section.bullets));
  return matches.length === 1 ? matches[0] : undefined;
}
