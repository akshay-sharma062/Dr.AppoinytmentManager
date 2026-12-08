import { test, expect } from '@playwright/test';

test.describe('MediCare Doctor Appointment System E2E', () => {
  test('Landing page displays hero, search filters, and seeded doctors', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Your Health, Our Priority/i })).toBeVisible();
    await expect(page.getByText('Dr. Ananya Sharma')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('span', { hasText: /^Cardiology$/ })).toBeVisible();
  });

  test('Patient registration, security redirect from /doctor/dashboard, booking, and doctor confirmation', async ({
    page,
  }) => {
    const uniqueEmail = `e2e.patient.${Date.now()}@example.com`;

    // 1. Register as Patient
    await page.goto('/register');
    await page.getByPlaceholder('Aarav Patel').fill('E2E Test Patient');
    await page.getByPlaceholder('aarav@example.com').fill(uniqueEmail);
    await page.getByPlaceholder('+91 98765 43210').fill('+91 9876501234');
    await page.getByPlaceholder('At least 8 characters').fill('Patient@1234');
    await page.getByRole('button', { name: /Create Patient Account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
    await expect(page.getByText(/Welcome back, E2E Test Patient/i)).toBeVisible();

    // 2. TEST 3: Patient attempts to access /doctor/dashboard -> redirected to /dashboard
    await page.goto('/doctor/dashboard');
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10000 });

    // 3. Patient browses doctors and books an appointment
    await page.goto('/dashboard/find-doctors');
    await expect(page.getByText('Dr. Ananya Sharma')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /^Book$/i }).first().click();

    // Step 1: Pick a future weekday
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    while (futureDate.getDay() === 0 || futureDate.getDay() === 6) {
      futureDate.setDate(futureDate.getDate() + 1);
    }
    const dateStr = futureDate.toISOString().slice(0, 10);

    await page.locator('input[type="date"]').fill(dateStr);
    await expect(page.getByText(/time slots available/i)).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Choose Time Slot/i }).click();

    // Step 2: Select first available slot
    await page.locator('button:has-text("AM"), button:has-text("PM")').first().click();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Step 3: Enter reason
    await page.getByPlaceholder(/Annual checkup/i).fill('E2E cardiac checkup');
    await page.getByRole('button', { name: /Review Booking/i }).click();

    // Step 4: Confirm
    await page.getByRole('button', { name: /Confirm Appointment/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/appointments/, { timeout: 10000 });
    await expect(page.getByText('E2E cardiac checkup')).toBeVisible();

    // 4. Sign out patient and login as Doctor
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await page.goto('/doctor/login');
    await page.getByPlaceholder('doctor@medicare.demo').fill('doctor@medicare.demo');
    await page.getByPlaceholder('••••••••').fill('Doctor@1234');
    await page.getByRole('button', { name: /Access Doctor Dashboard/i }).click();

    await expect(page).toHaveURL(/\/doctor\/dashboard/, { timeout: 10000 });
    await expect(page.getByText('Clinical Dashboard')).toBeVisible();

    // 5. Doctor confirms the E2E appointment
    await page.goto('/doctor/appointments');
    await expect(page.getByText('E2E Test Patient')).toBeVisible({ timeout: 10000 });
    const row = page.locator('tr', { hasText: 'E2E Test Patient' }).first();
    await row.locator('button[title="Confirm"]').click();
    await expect(row.getByText('Confirmed')).toBeVisible({ timeout: 10000 });
  });
});

