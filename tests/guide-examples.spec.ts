import { expect, test, type Locator } from '@playwright/test';
import { guides } from '../src/data/resources';

const target: Record<string, string> = {
  'camera-equipment-checkout-sheet': 'partial-returns',
  'camera-kit-return-checklist': 'partial-returns',
  'time-and-materials-ticket-template': 'unsigned-ticket',
  'how-to-document-extra-work': 'offline-ticket',
  'what-to-include-in-a-tm-ticket': 'unsigned-ticket',
  'equipment-checkout-log-template': 'partial-returns',
  'tool-sign-out-sheet': 'team-sync',
  'how-to-track-borrowed-tools': 'team-sync',
  'puppy-weight-log-template': 'weight-units',
  'newborn-puppy-record-keeping': 'resume-round',
  'puppy-litter-care-record': 'resume-round',
  'calving-record-book-template': 'untagged',
  'calf-birth-record-sheet': 'birth-weight',
  'offline-calving-records': 'offline-births',
  'invoice-template-repeat-customers': 'repeat-invoice',
  'repeat-invoice-workflow': 'repeat-invoice',
  'estimate-to-invoice-workflow': 'free-documents',
  'how-to-import-a-workout': 'repeat-workout',
  'for-time-emom-amrap-timer': 'timers',
  'compare-repeat-workouts': 'test-conditions',
};
async function activate(entry: Locator, mobile: boolean) {
  expect((await entry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  if (mobile) await entry.tap();
  else await entry.press('Enter');
}

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  const lang = prefix ? 'zh' : 'en';
  const tr = (pair: string[]) => pair[prefix ? 1 : 0];

  test(
    lang +
      ' guides show all three example columns and the complete note without page overflow',
    async ({ page, isMobile }) => {
      test.setTimeout(90000);
      await page.setViewportSize(
        isMobile ? { width: 320, height: 568 } : { width: 1280, height: 800 },
      );
      const examples = guides.filter((g) => g.workedExample);
      expect(examples).toHaveLength(11);
      for (const guide of examples) {
        const data = guide.workedExample!;
        await page.goto(prefix + '/guides/' + guide.slug);
        await activate(
          page.locator('.task-shortcuts a[href="#worked-example"]'),
          isMobile,
        );
        const sample = page.locator('#worked-example');
        await expect(
          sample.getByRole('heading', { name: tr(data.title), exact: true }),
        ).toBeInViewport({ ratio: 0.99 });
        const area = sample.getByRole('region', {
          name: tr(data.title),
          exact: true,
        });
        await expect(area).toHaveAttribute('tabindex', '0');
        const table = area.getByRole('table', {
          name: tr(data.caption),
          exact: true,
        });
        expect(data.columns).toHaveLength(3);
        await expect(table.getByRole('columnheader')).toHaveText(
          data.columns.map(tr),
        );
        await expect(table.getByRole('rowheader')).toHaveText(
          data.rows.map((row) => tr(row[0])),
        );
        await expect(table.getByRole('cell')).toHaveText(
          data.rows.flatMap((row) => row.slice(1).map(tr)),
        );
        await expect(sample.locator('p').last()).toHaveText(tr(data.note));
        const coverage = await area.evaluate((region) => {
          const visible = (cell: Element) => {
            const box = cell.getBoundingClientRect(),
              frame = region.getBoundingClientRect();
            return box.left >= frame.left - 1 && box.right <= frame.right + 1;
          };
          const title = document.createRange();
          title.selectNodeContents(region.querySelector('caption')!);
          const captionFits = () => {
            const frame = region.getBoundingClientRect();
            const lines = Array.from(title.getClientRects());
            return (
              lines.length > 0 &&
              lines.every(
                (line) =>
                  line.left >= frame.left - 1 && line.right <= frame.right + 1,
              )
            );
          };
          const start = captionFits();
          const first = visible(region.querySelector('thead th')!);
          const localOverflow = region.scrollWidth > region.clientWidth + 1;
          region.scrollLeft = (region.scrollWidth - region.clientWidth) / 2;
          const middle = captionFits();
          region.scrollLeft = region.scrollWidth;
          const end = captionFits();
          const last = visible(
            region.querySelector('tbody tr:last-child td:last-child')!,
          );
          region.scrollLeft = 0;
          return {
            first,
            last,
            readableCaption: start && middle && end,
            localOverflow,
            documentFits: document.documentElement.scrollWidth <= innerWidth,
          };
        });
        expect(coverage, guide.slug).toEqual({
          first: true,
          last: true,
          readableCaption: true,
          localOverflow: isMobile,
          documentFits: true,
        });
        if (guide.slug === 'invoice-template-repeat-customers') {
          const amounts = [2 * 45, 1.5 * 30, 3 * 2.25];
          for (const [i, price] of [
            ...amounts,
            amounts.reduce((a, b) => a + b, 0),
          ].entries())
            await expect(
              table.locator('tbody tr').nth(i).locator('td').last(),
            ).toContainText(price.toFixed(2));
        }
        if (guide.slug === 'repeat-invoice-workflow') {
          for (const term of [
            'STUDIO-104',
            'STUDIO-105',
            '80',
            String(2.5 * 40 + 12),
          ])
            await expect(table).toContainText(term);
          await expect(table).not.toContainText('DEMO-104');
        }
        await expect(
          sample.locator('..').locator('a[href$="#filled-example"]'),
        ).toHaveAttribute(
          'href',
          prefix + '/templates/' + guide.template + '#filled-example',
        );
      }
    },
  );

  test(
    lang +
      ' guide links land on a matching product question, with or without a table',
    async ({ page, isMobile }) => {
      test.setTimeout(120000);
      if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
      const paths = guides.filter((g) => g.slug in target);
      expect(paths).toHaveLength(Object.keys(target).length);
      for (const guide of paths) {
        const answer = target[guide.slug];
        const id = answer === 'test-conditions' ? answer : 'help-' + answer;
        const url = prefix + '/products/' + guide.app + '#' + id;
        await page.goto(prefix + '/guides/' + guide.slug);
        await expect(
          page.locator('.task-shortcuts a[href="#worked-example"]'),
        ).toHaveCount(guide.workedExample ? 1 : 0);
        const link = page.locator('#app-workflow .workflow-answer a');
        await expect(link).toHaveAttribute('href', url);
        const question = (await link.innerText()).trim();
        await activate(link, isMobile);
        await expect(page).toHaveURL(url);
        const heading = page.locator('#' + id + ' h3');
        await expect(heading).toHaveText(question);
        await expect(heading).toBeInViewport({ ratio: 0.99 });
        await expect(page.locator('#' + id + ' > p')).toBeInViewport();
      }
    },
  );
}

// Keep paper links on the same localized routes as screen links.
for (const prefix of ['', '/zh']) {
  test(
    (prefix ? 'zh' : 'en') +
      ' printed guides keep the checklist, date, source and worksheet addresses',
    async ({ page }) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width: 680, height: 920 });
      await page.emulateMedia({ media: 'print' });
      for (const guide of guides.filter((g) => g.slug in target)) {
        const path = prefix + '/guides/' + guide.slug;
        await page.goto(path);
        const heading = page.locator('.resource-intro');
        await expect(heading).toHaveAttribute('data-guide', path);
        await expect(heading.locator('.resource-dates')).toBeVisible();
        await expect(page.locator('.guide-navigation')).toBeHidden();
        await expect(page.locator('.task-shortcuts')).toBeHidden();
        await expect(
          page.locator('#record-checklist ~ div table'),
        ).toBeVisible();
        await expect(
          page.locator('.resource-body section:has(> #record-checklist)'),
        ).toHaveCSS('break-inside', 'avoid');
        const sheet = page.locator('.free-resource > a.button');
        await expect(sheet).toHaveAttribute(
          'href',
          prefix + '/templates/' + guide.template,
        );
        const source = page.locator('.guide-sources li a');
        await expect(source).toHaveCount(2);
        for (const link of [heading, sheet, source.first(), source.last()]) {
          expect(
            await link.evaluate((e) => getComputedStyle(e, '::after').content),
          ).toContain('hailinklabs.com');
        }
        if (guide.workedExample) {
          await expect(page.locator('#worked-example')).toHaveCSS(
            'break-inside',
            'avoid',
          );
          await expect(page.locator('#worked-example > h3 + p')).toBeHidden();
          await expect(
            page.locator('#worked-example > p').last(),
          ).toBeVisible();
        }
      }
    },
  );
}
