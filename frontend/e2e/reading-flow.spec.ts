import { test, expect } from '@playwright/test';

test('student can browse Reading catalog, answer Bees on guard, and review score', async ({ page }) => {
  // 1. Open Reading Hub
  await page.goto('/skills/reading');
  await expect(page.getByText('[Simulation Q4] Bees on guard')).toBeVisible();

  // 2. Open Practice Room
  await page.getByText('[Simulation Q4] Bees on guard').click();
  await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  await expect(page.getByRole('heading', { name: 'Bees on guard' })).toBeVisible();

  // 3. Answer Q1 (TFNG) and Q5 (inline gap fill)
  await page.locator('#question-1').getByText('FALSE', { exact: true }).click();
  await page.getByLabel('Answer for question 5').fill('maize');

  // 4. Open Finish modal and verify guest check displays review screen
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Check Locally' }).click();

  await expect(page.getByText('Answer Key & Review')).toBeVisible();
  await expect(page.getByText('2 / 7')).toBeVisible();
});

test('student can switch passages and review a 40-question Full Reading test', async ({ page }) => {
  // 1. Open Full Tests catalog
  await page.goto('/skills/reading/full-test');
  await expect(
    page.getByText('[Simulation Full Test 1] Megacity Farms, Deep Oceans & Memory')
  ).toBeVisible();

  // 2. Launch Full Test and answer Q1 in Passage 1
  await page
    .getByText('[Simulation Full Test 1] Megacity Farms, Deep Oceans & Memory')
    .click();
  await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  await expect(
    page.getByRole('heading', { name: 'Vertical Farming in Modern Megacities' })
  ).toBeVisible();

  await page.locator('#question-1').getByText('FALSE', { exact: true }).click();

  // 3. Switch to Passage 2 via footer pill and answer Q23
  await page.locator('footer').getByRole('button', { name: /Passage 2/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Mapping the Abyssal Ocean Floor' })
  ).toBeVisible();

  await page.getByLabel('Answer for question 23').fill('hemp');

  // 4. Switch to Passage 3 via footer pill and answer Q32
  await page.locator('footer').getByRole('button', { name: /Passage 3/ }).click();
  await expect(
    page.getByRole('heading', { name: 'The Myth of Photographic Memory' })
  ).toBeVisible();

  await page.locator('#question-32').getByText('YES', { exact: true }).click();

  // 5. Check locally and test Answer Key passage filters
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Check Locally' }).click();

  await expect(page.getByText('Answer Key & Review')).toBeVisible();
  await expect(page.getByText('3 / 40')).toBeVisible();

  await page.getByRole('button', { name: /Passage 2/ }).click();
  await expect(
    page.getByText('In the past, sailors dropped weighted _____ ropes to check sea depth.')
  ).toBeVisible();
  await expect(
    page.getByText('Vertical farms always require newly constructed high-rise buildings.')
  ).toHaveCount(0);
});