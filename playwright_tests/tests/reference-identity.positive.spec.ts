import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Reference identity controls', () => {
  test('publishes a polite loading announcement while a staff lookup is pending', async ({ page }) => {
    await page.goto('/?staff-lookup-pending');

    await expect(page.getByTestId('reference-identity-controls').getByText('Loading', { exact: true })).toBeVisible();
    await expect(page.locator('[aria-live="polite"]').filter({ hasText: /^Loading$/ })).toHaveCount(1);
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
