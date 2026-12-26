import { test, expect } from '@playwright/test';
import { guides, templates } from '../src/data/resources';
import { listings } from '../src/data/catalog';
import { buildAppStoreUrl, campaignName } from '../src/data/app-store';
for (const prefix of ['', '/zh']) {
  test(`${prefix || 'English'} template cards offer named downloads in the page language`, async ({
    page,
  }) => {
    await page.goto(`${prefix}/templates`);
    const cards = page.locator('.template-cards article');
    await expect(cards).toHaveCount(templates.length);
    for (const sheet of templates) {
      const title = sheet.title[prefix ? 1 : 0];
      const card = cards.filter({
        has: page.getByRole('heading', { name: title, exact: true }),
      });
      const csv = card.locator(
        `a[href="/downloads/${sheet.slug}${prefix ? '-zh' : ''}.csv"][download]`,
      );
      await expect(csv).toHaveAccessibleName(
        `${prefix ? '中文 CSV' : 'English CSV'} — ${title}`,
      );
      await expect(card.locator('a[href$=".pdf"]')).toHaveAccessibleName(
        `${prefix ? 'Letter PDF（英文）' : 'Letter PDF (English)'} — ${title}`,
      );
      await expect(card.locator('a[href$=".xlsx"][download]')).toHaveCount(
        sheet.slug === 'repeat-customer-invoice' ? 1 : 0,
      );
    }
    const workbook = page.waitForEvent('download');
    await cards.locator('a[href$=".xlsx"]').click();
    const file = await workbook;
    expect(await file.failure()).toBeNull();
    expect(file.suggestedFilename()).toBe('repeat-customer-invoice.xlsx');
  });

  test(`${prefix || 'English'} printing keeps guide content and isolates the blank worksheet`, async ({
    page,
  }) => {
    await page.emulateMedia({ media: 'print' });
    await page.goto(`${prefix}/guides/how-to-import-a-workout`);
    await expect(page.locator('#sample-plan pre')).toBeVisible();
    for (const selector of [
      '#record-checklist ~ div table',
      '#workflow + ol',
      '#common-mistakes + ul',
    ]) {
      await expect(page.locator(selector)).toBeVisible();
    }

    await page.goto(`${prefix}/guides/workout-timing`);
    await expect(page.locator('.resource-faq').first()).toBeVisible();
    await page.goto(`${prefix}/templates`);
    await expect(
      page.locator('a[href$="/templates/repeat-workout-log"]').first(),
    ).toBeVisible();

    await page.goto(`${prefix}/templates/repeat-customer-invoice`);
    await expect(page.locator('.print-only table').first()).toBeVisible();
    await expect(page.locator('.resource-product-details')).toBeHidden();
    await expect(page.locator('#filled-example')).toBeHidden();

    await page.goto(`${prefix}/templates/camera-kit-return-checklist`);
    const returnFields = page.locator(
      '.print-only .metadata-table tbody th[scope="row"]:first-child',
    );
    await expect(returnFields.first()).toBeVisible();
    await expect(
      page.locator('.print-only .metadata-table tbody td .write-line'),
    ).toHaveCount(3);
    await expect(returnFields).toHaveText(
      prefix
        ? ['交接编号／借用人', '归还核对时间', '原始借出记录']
        : ['Handoff / borrower', 'Checked at', 'Original checkout'],
    );
  });

  test(`${prefix || 'English'} compact navigation and direct resource links at 320px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 650 });
    await page.goto(`${prefix}/guides`);
    const header = page.locator('.site-header');
    const navigation = header.locator('nav');
    const bounds = await header.boundingBox();
    expect(bounds!.height).toBeLessThan(120);
    const linkRows = await navigation.locator('a').evaluateAll((links) =>
      links.map((link) => ({
        top: link.getBoundingClientRect().top,
        height: link.getBoundingClientRect().height,
      })),
    );
    expect(new Set(linkRows.map((link) => link.top)).size).toBe(1);
    expect(linkRows.every((link) => link.height >= 44)).toBe(true);
    await expect(header.locator('.language-switch')).toHaveAttribute(
      'href',
      prefix ? '/guides' : '/zh/guides',
    );
    await expect(
      page.locator('.resource-breadcrumb a[href$="/guides"]'),
    ).toHaveCount(0);
    await expect(page.locator('.guide-group-title')).toHaveCount(5);

    await page.goto(`${prefix}/templates/repeat-workout-log`);
    const downloads = page.locator('.resource-downloads');
    await expect(downloads.locator('a[href$=".csv"]')).toHaveCount(2);
    await expect(
      downloads.locator('a[href$="/repeat-workout-log.pdf"]'),
    ).toContainText('Letter PDF');
    const regionNames = await page
      .locator('.worksheet-preview [role="region"]')
      .evaluateAll((regions) =>
        regions.map((region) => region.getAttribute('aria-label')),
      );
    expect(regionNames).toHaveLength(4);
    expect(new Set(regionNames).size).toBe(regionNames.length);
    await expect(page.locator('.print-only [tabindex]')).toHaveCount(0);
  });

  test(`${prefix || 'English'} resource clusters, answers and real App Store banners`, async ({
    request,
  }) => {
    test.setTimeout(120_000);
    for (const g of guides) {
      const response = await request.get(`${prefix}/guides/${g.slug}`);
      expect(response.status()).toBe(200);
      const html = await response.text();
      expect(html).toContain('class="quick-answer"');
      expect(html).toContain(
        `app-id=${listings[g.app].url.match(/id(\d+)/)![1]}`,
      );
      expect(html).toContain(`${prefix}/templates/${g.template}`);
      expect(html).toContain(`${prefix}/products/${g.app}`);
      expect(html).toContain('"@type":"Article"');
      expect(html).not.toMatch(/"@type":"(?:FAQPage|Review)"/);
    }
    for (const t of templates) {
      const r = await request.get(`${prefix}/templates/${t.slug}`);
      expect(r.status()).toBe(200);
      const html = await r.text();
      expect(html).toContain(`href="/downloads/${t.slug}.pdf"`);
      expect(html).toContain(
        `href="/downloads/${t.slug}${prefix ? '-zh' : ''}.csv"`,
      );
      expect(html).toContain('class="print-sheet"');
      for (const suffix of ['.pdf', '.csv', '-zh.csv']) {
        const asset = await request.get(`/downloads/${t.slug}${suffix}`);
        expect(asset.status()).toBe(200);
        expect(asset.headers()['content-type']).toContain(
          suffix === '.pdf' ? 'application/pdf' : 'text/csv',
        );
        const bytes = await asset.body();
        expect(bytes.length).toBeGreaterThan(100);
        if (suffix === '.pdf')
          expect(bytes.toString('utf8', 0, 5)).toBe('%PDF-');
      }
    }
  });
}
test('direct answers and template downloads work with JavaScript disabled', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}/guides/time-and-materials-ticket-template`);
  await expect(page.locator('.quick-answer')).toContainText('labor hours');
  await page
    .getByRole('link', { name: 'View, print or download the template' })
    .click();
  await expect(
    page.locator('.worksheet-preview .print-sheet table tbody tr'),
  ).toHaveCount(
    templates
      .find((t) => t.app === 'tmproof')!
      .sections.reduce((n, section) => n + section.blankRows, 0),
  );
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('link', {
      name: 'Download CSV · English · Time and Materials Ticket Template',
      exact: true,
    })
    .click();
  expect((await downloadPromise).suggestedFilename()).toBe(
    'time-and-materials-ticket.csv',
  );
  await page.locator('.language-switch').click();
  await expect(page.locator('h1')).toHaveText('工时与材料工单模板');
  await context.close();
});
test('campaigns retain normal links without a provider and use stable legal-length names', () => {
  expect(
    buildAppStoreUrl({
      slug: 'tmproof',
      source: 'guide',
      content: 'tm_ticket',
      providerToken: null,
    }),
  ).toBe(listings.tmproof.url);
  const names = new Set<string>();
  for (const item of [...guides, ...templates]) {
    const source = guides.includes(item as (typeof guides)[number])
      ? 'guide'
      : 'template';
    const name = campaignName(item.app, source, item.slug);
    expect(name.length).toBeLessThanOrEqual(30);
    expect(names.has(name)).toBe(false);
    names.add(name);
    expect(campaignName(item.app, source, item.slug)).toBe(name);
    const url = new URL(
      buildAppStoreUrl({
        slug: item.app,
        source,
        content: item.slug,
        providerToken: '987654321',
      })!,
    );
    expect(url.searchParams.get('pt')).toBe('987654321');
    expect(url.searchParams.get('ct')).toBe(name);
    expect(url.searchParams.get('mt')).toBe('8');
  }
  expect(
    buildAppStoreUrl({ slug: 'linelilt', providerToken: null }),
  ).toBeUndefined();
  expect(() =>
    buildAppStoreUrl({ slug: 'samejob', providerToken: 'placeholder' }),
  ).toThrow();
});

test.describe('Worksheet and demo journeys without scripting', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  for (const prefix of ['', '/zh']) {
    test(`${prefix || 'en'} filled examples lead to their own App, not the catalog campaign`, async ({
      page,
    }) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width: 320, height: 640 });
      for (const sheet of templates) {
        await page.goto(prefix + '/templates/' + sheet.slug);
        await page.locator('a.button[href="#filled-example"]').click();
        await expect(page.locator('#filled-example')).toBeInViewport();
        const hint: Record<string, string[]> = {
          calvingpocket: ['D01', 'CALF-42', 'D02'],
          litterround: ['L1-A', '350', '365', 'L1-B', '370'],
          samejob: ['141.75', '1.5'],
          tmproof: ['DEMO-T07', '186'],
        };
        for (const label of hint[sheet.app] || []) {
          await expect(page.locator('.example-tip')).toContainText(label);
          await expect(
            page
              .locator('.worksheet-example table')
              .filter({ hasText: label })
              .first(),
          ).toBeVisible();
        }
        const shortcut = page.locator(
          '.example-actions a[href="#app-workflow"]',
        );
        await expect(shortcut).toBeVisible();
        expect((await shortcut.boundingBox())!.height).toBeGreaterThanOrEqual(
          44,
        );
        await shortcut.click();
        await expect(page.locator('#app-workflow h2')).toBeInViewport();
        await expect(
          page.locator('#app-workflow .store-download a'),
        ).toHaveAttribute(
          'href',
          buildAppStoreUrl({
            slug: sheet.app,
            source: 'template',
            content: sheet.slug,
          })!,
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      }
    });
    test(`${prefix || 'en'} watch pages distinguish demo links and explain the season export`, async ({
      page,
    }) => {
      for (const slug of ['calvingpocket', 'gearproof']) {
        await page.goto(prefix + '/products/' + slug + '/demo');
        const store = page.locator('main .store-download a');
        await expect(store).toHaveAttribute(
          'href',
          buildAppStoreUrl({ slug, content: 'demo' })!,
        );
        expect(campaignName(slug, 'product', 'demo')).not.toBe(
          campaignName(slug, 'product'),
        );
        if (slug === 'calvingpocket') {
          await page.locator('a[href="#season-check"]').click();
          await expect(page.locator('#season-check h2')).toBeInViewport();
          for (const term of [
            'DEMO057',
            'Untagged #1',
            'DEMO-A101',
            'Export Current Season CSV',
            'UTC',
            'Printable Season Report',
            'Create Full Backup',
          ])
            await expect(page.locator('#season-check')).toContainText(term);
          await page.locator('a[href="#try-calvingpocket"]').click();
          await expect(store).toBeInViewport();
        }
      }
    });
  }
});
