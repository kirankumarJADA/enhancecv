export function splitProfile(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const header =
    /^(?:headline|about|summary|experience|education|skills|top skills|activity|featured|projects|certifications|recommendations|licenses & certifications|languages|interests)\s*:?$/i;
  function section(label: RegExp) {
    const start = lines.findIndex((line) => label.test(line));
    if (start < 0) return '';
    const end = lines.findIndex((line, i) => i > start && header.test(line));
    return lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
  }
  const headline =
    section(/^headline:?$/i).split('\n')[0] ||
    (!header.test(lines[0] || '') ? lines[0] || '' : '');
  const about =
    section(/^(about|summary):?$/i) ||
    (!lines.some((line) => header.test(line)) ? lines.slice(1).join('\n') : '');
  const skills = section(/^(top )?skills:?$/i)
    .split(/[\n,•]/)
    .map((x) => x.trim())
    .filter(Boolean);
  return {
    headline: headline.slice(0, 220),
    about: about.slice(0, 2600),
    skills: skills.slice(0, 40).join(', '),
  };
}

export function profileTips(headline: string, content: string, target: string) {
  const tips: string[] = [];
  const words =
    target
      .toLowerCase()
      .match(/[\p{L}\d+#]+/gu)
      ?.filter((w) => w.length > 2) || [];
  const missing = words.filter((w) => !headline.toLowerCase().includes(w));
  if (!headline)
    tips.push(
      'No headline was visible. Paste your current headline to check how it presents your role.',
    );
  else if (missing.length)
    tips.push(
      'Your headline does not mention “' +
        missing.join(' ') +
        '”. If accurate, put the target role near the beginning.',
    );
  else if (headline.length < 36)
    tips.push(
      'Your headline is short. Add a specialty, tool or audience that distinguishes your work.',
    );
  else if (headline.length > 120)
    tips.push(
      'Put the most important role and specialty in the first 80 characters so they survive truncation.',
    );
  else
    tips.push(
      'Keep the role easy to spot. Follow it with one specialty and an outcome you can support.',
    );
  const vague = headline.match(
    /\b(passionate|hardworking|motivated|results[- ]driven|enthusiast|aspiring|open to work|job seeker)\b/i,
  );
  if (vague)
    tips.push(
      'Replace “' +
        vague[0] +
        '” with a concrete project, skill or type of work you want.',
    );
  if (
    /\d+(?:[.,]\d+)?\s*(?:%|users|customers|students|clients|hours|teams|projects|requests|orders)\b|\d%/i.test(
      content,
    )
  )
    tips.push(
      'A number is visible. Explain what you personally changed and how you measured it.',
    );
  else
    tips.push(
      'The visible text has no clear measure of impact. Add one real result to About, such as time saved or a problem solved.',
    );
  if (content.length < 150)
    tips.push(
      'There is little context in this preview. Use the opening lines of About to explain who you help and how.',
    );
  return tips;
}
