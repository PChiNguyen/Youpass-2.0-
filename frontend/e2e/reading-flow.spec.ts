import { test, expect } from '@playwright/test';

test('guest draft survives /register?next=... redirect, grades on backend, and appears on dashboard', async ({
  page,
}, testInfo) => {
  const uniqueEmail = `e2e-drill-${Date.now()}-${testInfo.workerIndex}@example.com`;

  // 1. Open Reading Hub as guest and launch Bees on guard
  await page.goto('/skills/reading');
  await expect(page.getByText('[Simulation Q4] Bees on guard')).toBeVisible();
  await page.getByText('[Simulation Q4] Bees on guard').click();

  await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  await expect(page.getByRole('heading', { name: 'Bees on guard' })).toBeVisible();

  // 2. Answer Q1 (TFNG) and Q5 (inline gap fill)
  await page.locator('#question-1').getByText('FALSE', { exact: true }).click();
  await page.getByLabel('Answer for question 5').fill('maize');

  // 3. Open Finish modal and verify Option B blocks guest local grading
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('Sign in to grade & view answer key')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check Locally' })).toHaveCount(0);

  // 4. Register via ?next= link and verify redirect back restores draft
  await page.getByRole('link', { name: 'Create Account' }).click();
  await expect(page).toHaveURL(/\/register\?next=/);

  await page.getByLabel('Full Name').fill('Playwright Student');
  await page.getByLabel('Email Address').fill(uniqueEmail);
  await page.getByLabel('Password (min 8 characters)').fill('strongpass123');
  await page.getByLabel('Confirm Password').fill('strongpass123');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  await expect(page.getByLabel('Answer for question 5')).toHaveValue('maize');

  // 5. Submit & Grade on backend and review score
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Submit & Grade' }).click();

  await expect(page.getByText('Answer Key & Review')).toBeVisible();
  await expect(page.getByText('2 / 7')).toBeVisible();

  // 6. Verify submission persisted to Dashboard history
  await page.goto('/dashboard');
  await expect(page.getByText('Practice History')).toBeVisible();
  await expect(page.getByText('[Simulation Q4] Bees on guard')).toBeVisible();
  await expect(page.getByText('2 / 7')).toBeVisible();
});

test('authenticated student can switch passages, submit 40-question Full Test, and filter review', async ({
  page,
}, testInfo) => {
  const uniqueEmail = `e2e-full-${Date.now()}-${testInfo.workerIndex}@example.com`;

  // 1. Register student first
  await page.goto('/register');
  await page.getByLabel('Full Name').fill('Full Test Student');
  await page.getByLabel('Email Address').fill(uniqueEmail);
  await page.getByLabel('Password (min 8 characters)').fill('strongpass123');
  await page.getByLabel('Confirm Password').fill('strongpass123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/');

  // 2. Open Full Tests catalog and launch Full Test
  await page.goto('/skills/reading/full-test');
  await expect(
    page.getByText('[Simulation Full Test 1] Megacity Farms, Deep Oceans & Memory')
  ).toBeVisible();
  await page
    .getByText('[Simulation Full Test 1] Megacity Farms, Deep Oceans & Memory')
    .click();

  await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  await expect(
    page.getByRole('heading', { name: 'Vertical Farming in Modern Megacities' })
  ).toBeVisible();

  await page.locator('#question-1').getByText('FALSE', { exact: true }).click();

  // 3. Switch to Passage 2 and answer Q23
  await page.locator('footer').getByRole('button', { name: /Passage 2/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Mapping the Abyssal Ocean Floor' })
  ).toBeVisible();
  await page.getByLabel('Answer for question 23').fill('hemp');

  // 4. Switch to Passage 3 and answer Q32
  await page.locator('footer').getByRole('button', { name: /Passage 3/ }).click();
  await expect(
    page.getByRole('heading', { name: 'The Myth of Photographic Memory' })
  ).toBeVisible();
  await page.locator('#question-32').getByText('YES', { exact: true }).click();

  // 5. Submit & Grade -> verify 3 / 40 + Band 4.5 + passage filter
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Submit & Grade' }).click();

  await expect(page.getByText('Answer Key & Review')).toBeVisible();
  await expect(page.getByText('3 / 40')).toBeVisible();
  await expect(page.getByText('Estimated Band')).toBeVisible();

  await page.getByRole('button', { name: /Passage 2/ }).click();
  await expect(
    page.getByText('In the past, sailors dropped weighted _____ ropes to check sea depth.')
  ).toBeVisible();
  await expect(
    page.getByText('Vertical farms always require newly constructed high-rise buildings.')
  ).toHaveCount(0);
});