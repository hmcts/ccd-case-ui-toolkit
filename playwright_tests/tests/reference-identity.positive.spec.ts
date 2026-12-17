import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Reference identity controls', () => {
  test('shows loading inline and keeps nearby controls clickable during a staff lookup', async ({ page }, testInfo) => {
    await page.goto('/?staff-lookup-pending');

    const staffField = page.getByTestId('staff-user-reference');
    const status = staffField.getByRole('status');
    await expect(status).toBeVisible();
    await expect(status).toHaveText('Loading');
    await expect(staffField.locator('ccd-loading-spinner')).toHaveCount(0);

    await staffField.scrollIntoViewIfNeeded();
    const screenshot = testInfo.outputPath('staff-lookup-inline.png');
    await page.screenshot({ path: screenshot });
    await testInfo.attach('Staff lookup loading inline', { path: screenshot, contentType: 'image/png' });

    await page.getByRole('button', { name: 'Refresh standard case' }).click();
    await expect(page.getByTestId('case-notifier-state')).toHaveText('4444-3333-2222-1111: STANDARD');
    await expect(status).toHaveText('Loading');
  });

  test('renders organisation and resolved staff and judicial identities', async ({ page }) => {
    await page.goto('/');
    const controls = page.getByTestId('reference-identity-controls');

    await expect(controls).toContainText('Reference Organisation');
    await expect(controls).toContainText('1 Test Street');
    await expect(controls).toContainText('Judicial Reader (judicial@example.test)');
    await expect(controls).toContainText('Staff Member');
  });
});
