# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: reading-flow.spec.ts >> student can switch passages and review a 40-question Full Reading test
- Location: e2e\reading-flow.spec.ts:25:1

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/skills/reading/full-test
Call log:
  - navigating to "http://localhost:3000/skills/reading/full-test", waiting until "load"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test('student can browse Reading catalog, answer Bees on guard, and review score', async ({ page }) => {
  4  |   // 1. Open Reading Hub
  5  |   await page.goto('/skills/reading');
  6  |   await expect(page.getByText('[Simulation Q4] Bees on guard')).toBeVisible();
  7  | 
  8  |   // 2. Open Practice Room
  9  |   await page.getByText('[Simulation Q4] Bees on guard').click();
  10 |   await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  11 |   await expect(page.getByRole('heading', { name: 'Bees on guard' })).toBeVisible();
  12 | 
  13 |   // 3. Answer Q1 (TFNG) and Q5 (inline gap fill)
  14 |   await page.locator('#question-1').getByText('FALSE', { exact: true }).click();
  15 |   await page.getByLabel('Answer for question 5').fill('maize');
  16 | 
  17 |   // 4. Open Finish modal and verify guest check displays review screen
  18 |   await page.getByRole('button', { name: 'Finish' }).click();
  19 |   await page.getByRole('button', { name: 'Check Locally' }).click();
  20 | 
  21 |   await expect(page.getByText('Answer Key & Review')).toBeVisible();
  22 |   await expect(page.getByText('2 / 7')).toBeVisible();
  23 | });
  24 | 
  25 | test('student can switch passages and review a 40-question Full Reading test', async ({ page }) => {
  26 |   // 1. Open Full Tests catalog
> 27 |   await page.goto('/skills/reading/full-test');
     |              ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3000/skills/reading/full-test
  28 |   await expect(
  29 |     page.getByText('[Simulation Full Test 1] Megacity Farms, Deep Oceans & Memory')
  30 |   ).toBeVisible();
  31 | 
  32 |   // 2. Launch Full Test and answer Q1 in Passage 1
  33 |   await page
  34 |     .getByText('[Simulation Full Test 1] Megacity Farms, Deep Oceans & Memory')
  35 |     .click();
  36 |   await expect(page).toHaveURL(/\/practice\/reading\/.+/);
  37 |   await expect(
  38 |     page.getByRole('heading', { name: 'Vertical Farming in Modern Megacities' })
  39 |   ).toBeVisible();
  40 | 
  41 |   await page.locator('#question-1').getByText('FALSE', { exact: true }).click();
  42 | 
  43 |   // 3. Switch to Passage 2 via footer pill and answer Q23
  44 |   await page.locator('footer').getByRole('button', { name: /Passage 2/ }).click();
  45 |   await expect(
  46 |     page.getByRole('heading', { name: 'Mapping the Abyssal Ocean Floor' })
  47 |   ).toBeVisible();
  48 | 
  49 |   await page.getByLabel('Answer for question 23').fill('hemp');
  50 | 
  51 |   // 4. Switch to Passage 3 via footer pill and answer Q32
  52 |   await page.locator('footer').getByRole('button', { name: /Passage 3/ }).click();
  53 |   await expect(
  54 |     page.getByRole('heading', { name: 'The Myth of Photographic Memory' })
  55 |   ).toBeVisible();
  56 | 
  57 |   await page.locator('#question-32').getByText('YES', { exact: true }).click();
  58 | 
  59 |   // 5. Check locally and test Answer Key passage filters
  60 |   await page.getByRole('button', { name: 'Finish' }).click();
  61 |   await page.getByRole('button', { name: 'Check Locally' }).click();
  62 | 
  63 |   await expect(page.getByText('Answer Key & Review')).toBeVisible();
  64 |   await expect(page.getByText('3 / 40')).toBeVisible();
  65 | 
  66 |   await page.getByRole('button', { name: /Passage 2/ }).click();
  67 |   await expect(
  68 |     page.getByText('In the past, sailors dropped weighted _____ ropes to check sea depth.')
  69 |   ).toBeVisible();
  70 |   await expect(
  71 |     page.getByText('Vertical farms always require newly constructed high-rise buildings.')
  72 |   ).toHaveCount(0);
  73 | });
```