import { expect, test } from '@playwright/test';

const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const SAMPLE_ESSAY = Array.from({ length: 24 }, (_, idx) => `renewable${idx}`).join(' ');

test('guest Writing draft survives /register?next=..., uploads Task 1 image, and polls AI report', async ({
  page,
}, testInfo) => {
  const uniqueEmail = `e2e-write-${Date.now()}-${testInfo.workerIndex}@example.com`;
  const fakeSubmissionId = '11111111-1111-4111-8111-111111111111';

  await page.goto('/skills/writing');
  await expect(
    page.getByText('[Simulation] Global Renewable Electricity Share (2000–2020)')
  ).toBeVisible();
  await page
    .getByText('[Simulation] Global Renewable Electricity Share (2000–2020)')
    .click();

  await expect(page).toHaveURL(/\/practice\/writing\/.+/);
  await page.getByLabel('Your essay response').fill(SAMPLE_ESSAY);

  await page.getByRole('button', { name: 'Grade Essay (Free AI)' }).click();
  await expect(
    page.getByText('Sign in to grade & view answer key')
  ).toBeVisible();

  await page.getByRole('link', { name: 'Create Account' }).click();
  await expect(page).toHaveURL(/\/register\?next=/);

  await page.getByLabel('Full Name').fill('Writing Student');
  await page.getByLabel('Email Address').fill(uniqueEmail);
  await page.getByLabel('Password (min 8 characters)').fill('strongpass123');
  await page.getByLabel('Confirm Password').fill('strongpass123');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/practice\/writing\/.+/);
  await expect(page.getByLabel('Your essay response')).toHaveValue(SAMPLE_ESSAY);

  await page.locator('input[type="file"]').setInputFiles({
    name: 'chart.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  });
  await expect(page.getByAltText('Task 1 chart reference')).toBeVisible();

  await page.route('**/api/submissions/writing', async (route) => {
    const body = route.request().postDataJSON() as {
      task_type?: string;
      image_base64?: string;
    };
    expect(body.task_type).toBe('task1');
    expect(body.image_base64).toContain('data:image/png;base64,');
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        submission_id: fakeSubmissionId,
        status: 'pending',
      }),
    });
  });

  await page.route(`**/api/submissions/${fakeSubmissionId}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: fakeSubmissionId,
        test_id: '22222222-2222-4222-8222-222222222222',
        user_id: '33333333-3333-4333-8333-333333333333',
        raw_score: null,
        achieved_band: 7.0,
        status: 'completed',
        submitted_at: new Date().toISOString(),
        user_answers: {
          task_type: 'task1',
          prompt: 'Describe renewable electricity share.',
          essay: SAMPLE_ESSAY,
          word_count: 24,
        },
        review_items: [],
        ai_feedback: {
          overall_band: 7.0,
          task_type: 'task1',
          summary: 'Clear overview and accurate trend comparisons.',
          chart_overview: 'Renewable share climbed steadily from 2000 to 2020.',
          criteria: [
            {
              criterion: 'task_response',
              label: 'Task Achievement',
              band: 7.0,
              feedback: 'Well-structured overview.',
            },
          ],
          strengths: ['Clear comparative phrasing'],
          improvements: ['Include exact peak percentages'],
          corrections: [
            {
              original: 'go up fast',
              suggestion: 'rose sharply',
              reason: 'Academic trend verb',
            },
          ],
        },
      }),
    });
  });

  await page.getByRole('button', { name: 'Grade Essay (Free AI)' }).click();
  await expect(page.getByText('AI Examiner Report')).toBeVisible();
  await expect(page.getByText('Overall Band')).toBeVisible();
  await expect(page.getByText('Chart Visual Analysis')).toBeVisible();
  await expect(page.getByText('Sentence Upgrades')).toBeVisible();
  await expect(page.getByText('rose sharply')).toBeVisible();
});