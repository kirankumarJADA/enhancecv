import type { ResumeData } from '../types';

// The editor has two flat lists, while the imported CV may have named rows.
// Preserve those rows and place new chips in a separate row until grouped.
export function updateSkills(
  skills: ResumeData['skills'],
  key: 'technical' | 'soft',
  values: string[],
) {
  skills[key] = values;
  if (!skills.categories?.length) return;
  const active = new Set(
    [...skills.technical, ...skills.soft].map((v) => v.toLowerCase()),
  );
  const groups = skills.categories
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => active.has(item.toLowerCase())),
    }))
    .filter((group) => group.items.length);
  const used = new Set(
    groups.flatMap((group) => group.items.map((item) => item.toLowerCase())),
  );
  for (const [name, items] of [
    ['Additional skills', skills.technical],
    ['Soft skills', skills.soft],
  ] as const) {
    const extra = items.filter((item) => !used.has(item.toLowerCase()));
    if (!extra.length) continue;
    const group = groups.find(
      (g) => g.category.toLowerCase() === name.toLowerCase(),
    );
    if (group) group.items.push(...extra);
    else groups.push({ category: name, items: extra });
    extra.forEach((item) => used.add(item.toLowerCase()));
  }
  skills.categories = groups;
}
