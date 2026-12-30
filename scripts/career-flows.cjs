// Run against the local Vite app with Chrome installed. No external API calls.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

async function check(root) {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 820 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(9000);
    const failures = [];
    let unavailable = true,
      finalRequests = 0,
      cover,
      prep;
    page.on('pageerror', (e) => failures.push(e.message));
    await page.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (url.origin !== root) return route.abort();
      if (!url.pathname.startsWith('/api/')) return route.continue();
      let json = {};
      if (url.pathname.endsWith('/match')) {
        if (unavailable)
          return route.fulfill({
            status: 503,
            json: { error: { message: 'Unavailable' } },
          });
        json = {
          job: {},
          match: { score: 27, matchedSkills: [], missingSkills: [] },
        };
      }
      if (url.pathname.endsWith('/cover-letter')) {
        cover = req.postDataJSON();
        json = {
          letter: {
            greeting: 'Dear team,',
            paragraphs: ['Real response text.'],
            closing: 'Regards, Jamie',
          },
          isFallback: true,
        };
      }
      if (url.pathname.endsWith('/interview/prep')) {
        prep = req.postDataJSON();
        json = {
          questions: [{ question: 'What is your approach?' }],
          isFallback: true,
        };
      }
      if (url.pathname.endsWith('/mock-final')) finalRequests++;
      if (url.pathname.endsWith('/discover'))
        return route.fulfill({
          status: 503,
          json: { error: { message: 'Unavailable' } },
        });
      return route.fulfill({ json });
    });
    const text = (label) => page.getByText(label).first();
    const go = async (path) => {
      await page.goto(root + path);
      await page.locator('main').first().waitFor();
    };
    const draft = async (ready) =>
      page.evaluate(
        (ready) =>
          localStorage.setItem(
            'curevo_builder_draft_v1_anonymous',
            JSON.stringify({
              version: 1,
              savedAt: Date.now(),
              step: ready ? 'ready' : 'idle',
              selectedTemplate: 'classic',
              resume: {
                personal: { fullName: 'Jamie Example', headline: 'Teacher' },
                experience: [],
                skills: { technical: [], soft: [] },
              },
            }),
          ),
        ready,
      );
    await go('/prepare-application');
    const calc = text(/Calculate job match/);
    await text('Start with your own CV').waitFor();
    assert(await calc.locator('..').isDisabled());
    const launch = page.getByRole('button', { name: /Launch & Track/ });
    assert(await launch.isDisabled());
    await go('/jobs');
    await text(/Tailor CV/).click();
    const jd = page.locator('.job-spec textarea');
    await jd.waitFor();
    assert((await jd.inputValue()).length > 20);
    console.log('Empty state and job handoff passed');
    await draft(true);
    await go('/prepare-application');
    await text('Jamie Example').waitFor();
    await page.locator('main input').nth(0).fill('Teacher');
    await page.locator('main input').nth(1).fill('Example School');
    await page
      .locator('main textarea')
      .fill('Teach mathematics and prepare weekly assessments for pupils.');
    await calc.click();
    await text(/Could not calculate/).waitFor();
    assert(await launch.isDisabled());
    unavailable = false;
    await calc.click();
    await text('27%').waitFor();
    await text(/Matched Authentic Skills \(0\)/).waitFor();
    await text(/Draft Cover Letter/).click();
    const letter = page.getByLabel('Cover letter', { exact: true });
    assert.equal(
      await letter.inputValue(),
      'Dear team,\n\nReal response text.\n\nRegards, Jamie',
    );
    assert.equal(cover.targetRole, 'Teacher');
    assert(cover.jobDescription.includes('mathematics'));
    assert.equal(cover.resume.personal.fullName, 'Jamie Example');
    await text(/Company Research & Interview Prep/).click();
    await text('What is your approach?').waitFor();
    assert.equal(prep.targetRole, 'Teacher');
    await text(/Final Application Package/).click();
    await text('Review your application').waitFor();
    await text('Add to Tracker').click();
    await text(/Saved to the tracker/).waitFor();
    await page.getByRole('button', { name: /Target Job/ }).click();
    await page.locator('main textarea').fill('Different vacancy');
    assert(await launch.isDisabled());
    console.log('Planner and stale result handling passed');
    await go('/interview?tab=mock&role=Teacher');
    await text(/Start Mock Interview/).click();
    await text('Finish Early').click();
    await text(/Interview ended without/).waitFor();
    assert.equal(finalRequests, 0);
    await go('/builder?mode=create&template=executive');
    await page.locator('.studio-options select').first().waitFor();
    assert.equal(
      await page.locator('.studio-options select').first().inputValue(),
      'executive',
    );
    await go('/jobs');
    await text(/Tailor CV/).click();
    await page.locator('textarea').filter({ visible: true }).first().waitFor();
    assert(
      await page
        .locator('textarea')
        .evaluateAll((fields) =>
          fields.some((field) => field.value.includes('Requirements:')),
        ),
    );
    await go('/applications');
    await page
      .getByText(/Example School/)
      .filter({ visible: true })
      .first()
      .waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page
      .getByRole('button', { name: /Tailor/ })
      .first()
      .click();
    await page.locator('textarea:visible').first().waitFor();
    assert(
      await page
        .locator('textarea')
        .evaluateAll((fields) =>
          fields.some((field) => field.value.includes('mathematics')),
        ),
    );
    assert.deepEqual(failures, []);
    console.log(
      'Empty interview, template selection and saved draft handoff passed',
    );
  } finally {
    await browser.close();
  }
}
async function run() {
  const { preview } =
    await import('../web/node_modules/vite/dist/node/index.js');
  const server = await preview({
    root: 'web',
    preview: { host: '127.0.0.1', port: 4297 },
  });
  try {
    await check(new URL(server.resolvedUrls.local[0]).origin);
  } finally {
    server.httpServer.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
