import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('requires an explicit gap candidate selection before virtual closure', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/');
  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByText('导入 PNG').first().click();
  const chooser = await chooserPromise;
  await chooser.setFiles({ name: '03_internal_gaps_open_strokes.png', mimeType: 'image/png', buffer: readFileSync('tests/fixtures/phase2/03_internal_gaps_open_strokes.png') });
  await expect(page.getByRole('region', { name: 'Phase 2 视觉辅助' })).toBeVisible();

  await page.getByRole('button', { name: '分析缺口' }).click();
  await expect(page.getByText(/请先选择候选/)).toBeVisible({ timeout: 10_000 });
  const acceptButton = page.getByRole('button', { name: '接受虚拟闭合' });
  await expect(acceptButton).toBeDisabled();
  const candidates = page.locator('button.phase2-candidate');
  await expect(candidates).toHaveCount(1, { timeout: 10_000 });
  await candidates.first().click();
  await expect(acceptButton).toBeEnabled();
  await acceptButton.click();
  await expect(page.getByText(/已接受候选/)).toBeVisible();
  expect(requests.every((url) => url.startsWith('http://127.0.0.1:4173/'))).toBe(true);
});
