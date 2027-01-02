import { expect, test } from '@playwright/test';

test.describe('LearnAboutAI End-to-End Journeys', () => {
  test('serves /api/health with security headers', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBe(true);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-frame-options']).toBe('DENY');
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe('ok');
  });

  test('manages PIN-protected profiles with 2-step delete confirmation and server enforcement', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Who's learning AI today\?/i })).toBeVisible();

    // Create a PIN-protected profile
    const addBtn = page
      .getByRole('button', { name: /Add Adult \/ Teen Profile|Add Family Member/i })
      .first();
    await addBtn.click();

    await page.getByLabel('Display Name').fill('E2E Parent');
    await page.getByLabel(/Optional 4-Digit PIN/i).fill('2468');
    await page.getByRole('button', { name: 'Create Profile' }).click();
    await expect(page.locator('button.profile-card-main', { hasText: 'E2E Parent' })).toBeVisible();

    // Confirm unauthenticated PATCH & DELETE on PIN-protected profile return 401
    const listRes = await request.get('/api/profiles');
    const { profiles } = (await listRes.json()) as { profiles: Array<{ id: string; name: string }> };
    const parentProfile = profiles.find((p) => p.name === 'E2E Parent')!;
    expect(
      (await request.patch(`/api/profiles/${parentProfile.id}`, { data: { clearPin: true } })).status()
    ).toBe(401);
    expect((await request.delete(`/api/profiles/${parentProfile.id}`)).status()).toBe(401);

    // Open PIN modal, test wrong PIN, then unlock with right PIN
    await page.locator('button.profile-card-main', { hasText: 'E2E Parent' }).click();
    const pinBox = page.getByLabel('Enter 4-digit profile PIN');
    await pinBox.fill('0000');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await expect(page.getByText(/Incorrect 4-digit PIN/i)).toBeVisible();

    await pinBox.fill('2468');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await expect(page.getByRole('heading', { name: /Welcome back, E2E Parent!/i })).toBeVisible();

    // Switch back to ProfilePicker, verify Edit requires PIN, then delete with 2-step confirmation
    await page.locator('button.profile-pill-btn', { hasText: 'E2E Parent' }).click();
    await page.getByLabel("Edit E2E Parent's profile").click();
    await expect(page.getByRole('heading', { name: /Enter PIN for E2E Parent/i })).toBeVisible();
    await page.getByLabel('Enter 4-digit profile PIN').fill('2468');
    await page.getByRole('button', { name: 'Unlock Profile' }).click();
    await page.getByRole('button', { name: /^Delete$/i }).click();
    await expect(page.getByRole('alert')).toContainText("Delete E2E Parent's profile?");
    await page.getByRole('button', { name: 'Confirm Delete' }).click();
    await expect(page.locator('button.profile-card-main', { hasText: 'E2E Parent' })).toHaveCount(0);
  });

  test('enforces mastery quiz remediation lock (409), unlocks retry variants, and awards mastery badge', async ({
    page,
    request,
  }) => {
    // Seed a fresh profile via API for deterministic E2E flow
    const created = await request.post('/api/profiles', {
      data: {
        name: 'E2E Learner',
        avatar: 'fox',
        color: '#10b981',
        readingLevel: 'explorer',
        includeCorporate: true,
        includeCoding: true,
        includeAntigravity: true,
      },
    });
    expect(created.status()).toBe(201);
    const { profile } = (await created.json()) as { profile: { id: string } };

    try {
      await page.goto('/');
      await page.locator('button.profile-card-main', { hasText: 'E2E Learner' }).click();
      await expect(page.getByRole('heading', { name: /Welcome back, E2E Learner!/i })).toBeVisible();

      // Open Module 1, check hash routing & reload persistence, and switch reading depth
      await page.getByRole('button', { name: /Continue: 1\./i }).click();
      await expect(page.getByRole('heading', { level: 1, name: /What is AI & Machine Learning\?/i })).toBeVisible();
      await expect(page).toHaveURL(/#\/module\/m1$/);

      await page.getByRole('button', { name: 'Pro', exact: true }).click();
      await expect(page.getByText(/PRO MODE/i)).toBeVisible();

      // Complete first section and jump to Lab, verify reload restores exact Lab pane
      await page.getByRole('button', { name: /Complete & Next Section/i }).click();
      await page.getByRole('button', { name: /Interactive Lab/i }).click();
      await expect(page).toHaveURL(/#\/module\/m1\/lab$/);
      await page.reload();
      await expect(page.getByRole('button', { name: /Ready for Mastery Quiz/i })).toBeVisible();
      await page.getByRole('button', { name: /Ready for Mastery Quiz/i }).click();
      await expect(page).toHaveURL(/#\/module\/m1\/quiz$/);

      // Pick a guaranteed wrong answer on Question 1 (options are shuffled), and option 0 for the rest
      const questionBlocks = page.locator('fieldset.question-block');
      const qCount = await questionBlocks.count();
      expect(qCount).toBeGreaterThanOrEqual(5);
      const q1Labels = questionBlocks.nth(0).locator('label.option-choice');
      const q1Count = await q1Labels.count();
      let pickedWrong = false;
      for (let j = 0; j < q1Count; j++) {
        const text = (await q1Labels.nth(j).textContent()) ?? '';
        if (text.includes('only runs in the cloud')) {
          await q1Labels.nth(j).locator('input[type="radio"]').click();
          pickedWrong = true;
          break;
        }
      }
      expect(pickedWrong).toBe(true);
      for (let i = 1; i < qCount; i++) {
        await questionBlocks.nth(i).locator('input[type="radio"]').first().click();
      }
      await page.getByRole('button', { name: 'Submit Mastery Quiz' }).click();
      await expect(page.getByText(/Let's Review Missed Concepts!/i)).toBeVisible();

      // Verify backend rejects forged score payload (400) and enforces HTTP 409 lock before review
      const forgedRes = await request.post(`/api/progress/${profile.id}/quiz`, {
        data: { moduleId: 'm1', score: 5, total: 5 },
      });
      expect(forgedRes.status()).toBe(400);

      const lockedRes = await request.post(`/api/progress/${profile.id}/quiz`, {
        data: {
          moduleId: 'm1',
          answers: { 'm1-q1': 0, 'm1-q2': 0, 'm1-q3': 0, 'm1-q4': 0, 'm1-q5': 0 },
        },
      });
      expect(lockedRes.status()).toBe(409);

      // Review flagged sections sequentially, waiting for each API save to update state
      await page.getByRole('button', { name: /Start Reviewing Flagged Material/i }).click();
      const confirmBtn = page.getByRole('button', { name: /Confirm Section Reviewed & Continue/i });
      for (let guard = 0; guard < 6; guard++) {
        if (await page.getByText(/Fresh Variant Questions/i).isVisible()) {
          break;
        }
        await expect(confirmBtn).toBeVisible();
        await Promise.all([
          page.waitForResponse(
            (res) => res.url().includes(`/api/progress/${profile.id}/section`) && res.status() === 200
          ),
          confirmBtn.click(),
        ]);
      }

      await expect(page.getByText(/Fresh Variant Questions/i)).toBeVisible();

      // Open Resources hub and verify certificate & downloads render
      await page.getByRole('button', { name: /^Resources$/i }).click();
      await expect(page.getByRole('heading', { name: /Downloadable Family AI Toolkit/i })).toBeVisible();
      await expect(page.getByText(/E2E Learner's Mastery Certificate/i)).toBeVisible();
    } finally {
      const delRes = await request.delete(`/api/profiles/${profile.id}`);
      expect(delRes.ok()).toBe(true);
    }
  });
});
