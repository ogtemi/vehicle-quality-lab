import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('SUR-06 owner can submit a survey with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const vehicle = page.getByLabel('Vehicle');
  await expect(vehicle).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  const score = page.getByLabel('Quality score');
  await expect(score).toBeFocused();
  await page.keyboard.type('5');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Submit survey' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Survey received.');
  await expect(vehicle).toHaveValue('');
});

test('SUR-07 form keeps the same submission key after an uncertain result', async ({ page }) => {
  const keys: string[] = [];
  await page.route('**/api/surveys', async route => {
    keys.push(route.request().headers()['idempotency-key']);
    if (keys.length === 1) await route.abort();
    else await route.fulfill({ status: 201, json: { id: 'fixture' } });
  });
  await page.goto('/');
  await page.getByLabel('Vehicle').selectOption('2022 Honda Civic');
  await page.getByLabel('Quality score').fill('4');
  const submit = page.getByRole('button', { name: 'Submit survey' });
  await submit.click();
  await expect(page.getByRole('status')).toHaveText('Connection interrupted. Try again.');
  await submit.click();
  await expect(page.getByRole('status')).toHaveText('Survey received.');
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
});

test('SUR-08 form passes automated WCAG A/AA checks', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Submit survey' })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});
