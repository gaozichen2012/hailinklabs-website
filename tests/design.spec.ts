import { expect, test } from '@playwright/test';
import { routes } from '../src/data/site';

for (const width of [320, 768])
  test(`every page reflows at ${width} pixels with usable navigation`, async ({
    page,
  }) => {
    // This aggregate check navigates all business routes at both widths. Give the full
    // matrix a realistic CI budget without relaxing any per-page assertion.
    test.setTimeout(120_000);
    {
      await page.setViewportSize({ width, height: 844 });
      for (const path of routes) {
        await page.goto(path);
        const layout = await page.evaluate(() => {
          const headings = Array.from(
            document.querySelectorAll('main h1, main h2, main h3'),
          );
          const badHeadings = headings.filter((heading) => {
            const rect = heading.getBoundingClientRect();
            return (
              rect.left < 0 ||
              rect.right > innerWidth ||
              heading.scrollWidth > heading.clientWidth
            );
          });
          const nav = Array.from(document.querySelectorAll('header a'));
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            clippedHeadings: badHeadings.map((heading) => heading.textContent),
            navigationSizes: nav.map((link) => {
              const { width, height } = link.getBoundingClientRect();
              return { width, height };
            }),
            levels: headings.map((heading) => Number(heading.tagName.slice(1))),
          };
        });
        expect(layout.overflow, `${path} at ${width}px`).toBe(false);
        expect(layout.clippedHeadings, `${path} at ${width}px`).toEqual([]);
        expect(
          layout.navigationSizes.every(
            ({ width, height }) => width >= 44 && height >= 44,
          ),
        ).toBe(true);
        for (let i = 1; i < layout.levels.length; i++) {
          expect(
            layout.levels[i] - layout.levels[i - 1],
            `${path} heading hierarchy`,
          ).toBeLessThanOrEqual(1);
        }
      }
    }
  });

for (const chinese of [false, true]) {
  test(`${chinese ? 'Chinese' : 'English'} visible keyboard focus and reduced motion remain available`, async ({
    page,
    browserName,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(chinese ? '/zh' : '/');
    const tabKey =
      browserName === 'webkit' && process.platform === 'darwin'
        ? 'Alt+Tab'
        : 'Tab';
    await page.keyboard.press(tabKey);
    const skip = page.getByRole('link', {
      name: chinese ? '跳至正文' : 'Skip to content',
    });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    await page.keyboard.press(tabKey);
    const tasks = [
      ['samejob', chinese ? '开票' : 'invoicing'],
      ['gearproof', chinese ? '登记器材借还' : 'equipment loans'],
      ['tmproof', chinese ? '填写现场工单' : 'field tickets'],
      ['hybridloop', chinese ? 'HybridLoop 为训练计时' : 'HybridLoop'],
    ];
    for (const [slug, name] of tasks) {
      const task = page
        .locator('.hero-bottom')
        .getByRole('link', { name, exact: true });
      await expect(task).toBeFocused();
      await expect(task).toBeInViewport();
      await expect(task).toHaveAttribute(
        'href',
        `${chinese ? '/zh' : ''}/products/${slug}`,
      );
      await page.keyboard.press(tabKey);
    }
    const products = page.getByRole('link', {
      name: chinese ? /浏览 \d+ 款 iPhone App/ : /Browse \d+ iPhone apps/,
    });
    await expect(products).toBeFocused();
    const focus = await products.evaluate((link) => {
      const style = getComputedStyle(link);
      return {
        outline: style.outlineStyle,
        width: parseFloat(style.outlineWidth),
        transition: style.transitionDuration,
      };
    });
    expect(focus.outline).not.toBe('none');
    expect(focus.width).toBeGreaterThanOrEqual(2);
    expect(focus.transition).toBe('0s');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/products#downloadable$/);
  });
}
