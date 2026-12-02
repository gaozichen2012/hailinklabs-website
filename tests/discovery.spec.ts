import { expect, test } from '@playwright/test';

for (const prefix of ['', '/zh']) {
  test(`${prefix || 'English'} discovery, support and real screenshots`, async ({
    page,
  }) => {
    await page.goto(`${prefix}/products`);
    await expect(page.locator('.catalog-group')).toHaveCount(5);
    await page.locator('.category-links a[href="#family"]').click();
    await expect(page.locator('#family')).toBeInViewport();
    await expect(page.locator('#family')).toContainText('TurnMath');
    await expect(page.locator('#family')).toContainText('MinuteSprout');
    await expect(page.locator('#family')).toContainText('StoryUndo');
    await expect(page.locator('#family')).toContainText('ClueMend');
    await page.locator(`header a[href="${prefix}/support"]`).click();
    const supportLinks = page.locator('.support-directory a');
    await expect(supportLinks).toHaveCount(29);
    const names = await supportLinks.allTextContents();
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b, 'en')));
    const shortcut = page.getByRole('link', {
      name: prefix ? '通过邮件联系支持' : 'Contact support by email',
    });
    await expect(page.locator('main a').first()).toBeVisible();
    await expect(page.locator('main a').first()).toHaveAttribute(
      'href',
      '#email-support',
    );
    await shortcut.press('Enter');
    await expect(page.locator('#email-support')).toBeFocused();
    await expect(page.locator('main a[href^="mailto:"]')).toBeInViewport();
    await page
      .locator('.support-directory a')
      .filter({ hasText: 'HearDraw' })
      .click();
    await expect(page).toHaveURL(/heardraw\/support$/);
    for (const slug of ['samejob', 'gearproof']) {
      await page.goto(`${prefix}/products/${slug}`);
      await expect(page.locator('.product-intro .price-summary')).toContainText(
        slug === 'samejob' ? '$29.99' : '$19.99',
      );
      await expect(page.locator('.product-intro .data-summary')).toBeVisible();
      const images = page.locator(
        '.product-gallery:not(.product-opening .product-gallery) img',
      );
      await expect(images).toHaveCount(7);
      for (const image of await images.all()) {
        await image.scrollIntoViewIfNeeded();
        await expect(image).toBeVisible();
        await expect
          .poll(() =>
            image.evaluate((el) => (el as HTMLImageElement).naturalWidth),
          )
          .toBeGreaterThan(0);
      }
    }
  });
}
