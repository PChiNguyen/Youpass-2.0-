import { expect, test } from '@playwright/test';

test('guest Listening draft survives /register?next=..., grades on backend, and unlocks Dashboard retake', async ({
  page,
}, testInfo) => {
  const uniqueEmail = `e2e-listen-drill-${Date.now()}-${testInfo.workerIndex}@example.com`;

  await page.goto('/skills/listening/part1');
  await expect(
    page.getByText('[Simulation] Booking a Hotel Room & Facilities')
  ).toBeVisible();
  await page
    .getByText('[Simulation] Booking a Hotel Room & Facilities')
    .click();

  await expect(page).toHaveURL(/\/practice\/listening\/.+/);
  await expect(page.getByText('Audio unavailable')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Part 1' })).toBeVisible();

  await page.getByLabel('Answer for question 1').fill('double');
  await page.getByLabel('Answer for question 2').fill('3');

  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(
    page.getByText('Sign in to grade & view answer key')
  ).toBeVisible();

  await page.getByRole('link', { name: 'Create Account' }).click();
  await expect(page).toHaveURL(/\/register\?next=/);

  await page.getByLabel('Full Name').fill('Listening Student');
  await page.getByLabel('Email Address').fill(uniqueEmail);
  await page.getByLabel('Password (min 8 characters)').fill('strongpass123');
  await page.getByLabel('Confirm Password').fill('strongpass123');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/practice\/listening\/.+/);
  await expect(page.getByLabel('Answer for question 1')).toHaveValue('double');

  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Submit & Grade' }).click();

  await expect(page.getByText('Answer Key & Review')).toBeVisible();
  await expect(page.getByText('2 / 4')).toBeVisible();
  await expect(page.getByText(/Single-part drill/)).toBeVisible();

  await page.goto('/dashboard');
  await expect(page.getByText('Practice History')).toBeVisible();
  await expect(
    page.getByText('[Simulation] Booking a Hotel Room & Facilities')
  ).toBeVisible();
  const retakeLink = page.getByRole('link', { name: 'Retake' }).first();
  await expect(retakeLink).toHaveAttribute('href', /\/practice\/listening\/.+/);
});

test('authenticated student can switch Parts, submit 40-question Full Listening test, and filter review', async ({
  page,
}, testInfo) => {
  const uniqueEmail = `e2e-listen-full-${Date.now()}-${testInfo.workerIndex}@example.com`;

  await page.goto('/register');
  await page.getByLabel('Full Name').fill('Full Listening Student');
  await page.getByLabel('Email Address').fill(uniqueEmail);
  await page.getByLabel('Password (min 8 characters)').fill('strongpass123');
  await page.getByLabel('Confirm Password').fill('strongpass123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/');

  await page.goto('/skills/listening/full-test');
  await expect(
    page.getByText(
      '[Simulation Full Test 1] Sports Centre, Museum, Energy & Coral Reefs'
    )
  ).toBeVisible();
  await page
    .getByText(
      '[Simulation Full Test 1] Sports Centre, Museum, Energy & Coral Reefs'
    )
    .click();

  await expect(page).toHaveURL(/\/practice\/listening\/.+/);
  await expect(
    page.getByRole('heading', { name: 'Riverview Sports Centre Enquiry' })
  ).toBeVisible();

  await page.getByLabel('Answer for question 1').fill('Carter');

  await page.locator('footer').getByRole('button', { name: /Part 2/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Harbour Museum Audio Guide' })
  ).toBeVisible();
  await page.locator('#question-11').getByText('A. 1884', { exact: true }).click();

  await page.locator('footer').getByRole('button', { name: /Part 4/ }).click();
  await expect(
    page.getByRole('heading', { name: 'The Biology of Coral Reefs' })
  ).toBeVisible();
  await page.getByLabel('Answer for question 31').fill('carbonate');

  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Submit & Grade' }).click();

  await expect(page.getByText('Answer Key & Review')).toBeVisible();
  await expect(page.getByText('3 / 40')).toBeVisible();
  await expect(page.getByText('Estimated Band')).toBeVisible();

  await page.getByRole('button', { name: /Part 2/ }).click();
  await expect(
    page.getByText('When was the Harbour Museum originally built?')
  ).toBeVisible();
  await expect(page.getByText('Member surname: _____')).toHaveCount(0);
});