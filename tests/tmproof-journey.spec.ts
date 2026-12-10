import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { buildAppStoreUrl } from '../src/data/app-store';

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  test(`${prefix || 'en'} T&M reader can compare the App, download its actual demo and reach pricing`, async ({
    page,
    request,
  }) => {
    await page.goto(`${prefix}/guides/time-and-materials-ticket-template`);
    await expect(page.locator('.task-shortcuts > .button')).toHaveAttribute(
      'href',
      `${prefix}/templates/time-and-materials-ticket`,
    );
    const shortcut = page.locator('.task-app-shortcut a');
    expect((await shortcut.boundingBox())!.y).toBeLessThan(
      (await page.locator('#record-checklist').boundingBox())!.y,
    );
    await shortcut.click();
    await expect(page).toHaveURL(new RegExp(`${prefix}/products/tmproof$`));
    await expect(
      page.locator('.product-intro .store-download a'),
    ).toHaveAttribute('href', buildAppStoreUrl({ slug: 'tmproof' })!);
    await page.locator('.product-intro a[href="#app-demo"]').click();
    await expect(page.locator('#app-demo h2')).toBeInViewport();
    const pdf = '/products/tmproof/demo-TM-000001.pdf';
    const downloadEvent = page.waitForEvent('download');
    await page.locator(`#app-demo a[href="${pdf}"]`).click();
    expect(await (await downloadEvent).failure()).toBeNull();
    const response = await request.get(pdf);
    expect(response.ok()).toBe(true);
    expect(
      createHash('sha256')
        .update(await response.body())
        .digest('hex'),
    ).toBe(
      createHash('sha256')
        .update(await readFile(`public${pdf}`))
        .digest('hex'),
    );
    await page.locator('.product-intro a[href="#pricing"]').click();
    await expect(page.locator('#pricing')).toBeInViewport();
    await expect(page.locator('#pricing')).toContainText('$9.99');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

for (const prefix of ['', '/zh']) {
  test(`${prefix || 'en'} T&M worksheet opens directly from the product and downloads without scripts`, async ({
    page,
  }) => {
    await page.goto(`${prefix}/products/tmproof`);
    const template = `${prefix}/templates/time-and-materials-ticket`;
    const link = page.locator(`.product-resource-links a[href="${template}"]`);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(template + '$'));
    const base = '/downloads/time-and-materials-ticket';
    for (const suffix of [
      '.pdf',
      '-a4.pdf',
      '-example.pdf',
      prefix ? '-zh.csv' : '.csv',
    ]) {
      const button = page.locator(
        `.resource-downloads a[href="${base + suffix}"]`,
      );
      const pending = page.waitForEvent('download');
      await button.focus();
      await page.keyboard.press('Enter');
      const download = await pending;
      expect(await download.failure()).toBeNull();
      expect(download.suggestedFilename()).toBe(
        'time-and-materials-ticket' + suffix,
      );
    }
  });
}

test('narrow T&M worksheet exposes every download on the first screen in both languages', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 667 });
  for (const prefix of ['', '/zh']) {
    await page.goto(`${prefix}/templates/time-and-materials-ticket`);
    const downloads = page.locator('.resource-downloads a');
    await expect(downloads).toHaveCount(5);
    for (const link of await downloads.all()) {
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(667);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
});

for (const prefix of ['', '/zh']) {
  test(`${prefix || 'en'} worksheet explains entries and acknowledgment within the instructions`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    await page.goto(`${prefix}/templates/time-and-materials-ticket`);
    const steps = page
      .locator('section')
      .filter({
        has: page.getByRole('heading', {
          name: prefix ? '如何使用' : 'How to use the sheet',
          exact: true,
        }),
      })
      .locator(':scope > ol');
    for (const text of prefix
      ? [
          '人工按人员和工时',
          '材料按品项和数量',
          '设备按实际使用时长',
          '照片对应的工作',
          '姓名、角色和签认日期',
          '与开票记录一同保存',
        ]
      : [
          'labor by person and hours',
          'materials by item and quantity',
          'equipment by time used',
          'photo reference',
          'name, role and the date',
          'with your invoice records',
        ]) {
      await expect(steps).toContainText(text);
    }
    await expect(steps).toContainText(
      prefix ? '不是合同或付款保证' : 'guarantee of payment',
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
