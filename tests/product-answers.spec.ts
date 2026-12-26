import { expect, test, type Locator, type Page } from '@playwright/test';

const products = {
  samejob: {
    'repeat-invoice': ['Invoice Again', 'Invoice Again'],
    'free-documents': ['Drafts do not count', '草稿不占额度'],
  },
  gearproof: {
    'partial-returns': ['three batteries', '三块电池'],
    'team-sync': ['no automatic cloud', '没有自动云同步'],
  },
  tmproof: {
    'unsigned-ticket': ['does not guarantee payment', '不保证付款'],
    'offline-ticket': ['locally', '本地'],
  },
  litterround: {
    'resume-round': ['pause and resume', '暂停后继续'],
    'weight-units': ['ounces', '盎司'],
  },
  calvingpocket: {
    untagged: ['Untagged', 'Untagged'],
    'birth-weight': ['Leave it blank', '可以留空'],
    'offline-births': ['App Store', 'App Store'],
  },
  hybridloop: {
    timers: ['AMRAP', 'AMRAP'],
    'repeat-workout': ['Save Only', 'Save Only'],
  },
} as const;
const sheets = [
  ['repeat-customer-invoice', 'samejob', 'repeat-invoice'],
  ['time-and-materials-ticket', 'tmproof', 'unsigned-ticket'],
  ['camera-kit-return-checklist', 'gearproof', 'partial-returns'],
  ['equipment-checkout-log', 'gearproof', 'team-sync'],
  ['puppy-weight-log', 'litterround', 'resume-round'],
  ['calving-record-sheet', 'calvingpocket', 'untagged'],
  ['repeat-workout-log', 'hybridloop', 'repeat-workout'],
] as const;
async function reach(
  page: Page,
  link: Locator,
  mobile: boolean,
  product: string,
  anchor: string,
) {
  const hash = '#help-' + anchor;
  const destination = product + hash;
  await expect(link).toHaveAttribute('href', destination);
  const question = (await link.innerText()).trim();
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  if (mobile) await link.tap();
  else await link.press('Enter');
  await expect(page).toHaveURL(destination);
  const heading = page.locator(hash).getByRole('heading', { level: 3 });
  await expect(heading).toHaveText(question);
  await expect(heading).toBeInViewport({ ratio: 0.99 });
  const answer = page.locator(hash + ' > p');
  await expect(answer).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  return { answer };
}
test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  const lang = prefix ? 'zh' : 'en';
  for (const [slug, topics] of Object.entries(products)) {
    test(
      lang +
        ' ' +
        slug +
        ' support finds the named answer in the same language',
      async ({ page, isMobile }) => {
        const product = prefix + '/products/' + slug;
        if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
        for (const [topic, words] of Object.entries(topics)) {
          await page.goto(product + '/support');
          await expect(page.locator('.support-topics a')).toHaveCount(
            Object.keys(topics).length,
          );
          const link = page.locator(
            '.support-topics a[href$="#help-' + topic + '"]',
          );
          const { answer } = await reach(page, link, isMobile, product, topic);
          await expect(answer).toContainText(words[prefix ? 1 : 0]);
        }
      },
    );
  }
  test(
    lang + ' worksheets answer the question behind the filled example',
    async ({ page, isMobile }) => {
      test.setTimeout(90000);
      if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
      for (const [slug, product, topic] of sheets) {
        await page.goto(prefix + '/templates/' + slug);
        const entry = page.locator('a.button[href="#filled-example"]');
        if (isMobile) await entry.tap();
        else await entry.press('Enter');
        await expect(page.locator('#filled-example')).toBeInViewport();
        const example = page.locator('.example-tip');
        await expect(example).toBeVisible();
        const terms: Record<string, string[]> = {
          'repeat-workout-log': ['9:48', '9:12', '8:55', '36'],
          'equipment-checkout-log': ['DEMO-H01', 'DEMO-H02'],
          'camera-kit-return-checklist': prefix
            ? ['电池', '充电器', '损坏']
            : ['batteries', 'charger', 'damage'],
        };
        for (const term of terms[slug] || [])
          await expect(example).toContainText(term);
        const step = page.locator('.example-actions a[href="#app-workflow"]');
        if (isMobile) await step.tap();
        else await step.press('Enter');
        await expect(page.locator('#app-workflow h2')).toBeInViewport();
        await reach(
          page,
          page.locator('#app-workflow a[href*="#help-"]'),
          isMobile,
          prefix + '/products/' + product,
          topic,
        );
      }
    },
  );
}
