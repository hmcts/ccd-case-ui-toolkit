import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Case viewer', () => {
  test('Case matches tables fill the tab with short match records', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/cases/case-details/PROBATE/GrantOfRepresentation/1111222233334444?host=case-viewer');

    // Match the Manage Cases styles that affect the table's layout.
    await page.addStyleTag({ content: `
      table:not(.govuk-table) { border-collapse: collapse; border-spacing: 0; width: 100%; }
      table:not(.govuk-table) :is(th, td) { padding: 10px 20px 10px 0; }
      .mat-mdc-tab-body-content { box-sizing: border-box; padding: 15px; }
      .govuk-visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }
    ` });

    const tab = page.getByRole('tab', { name: 'Case matches', exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');

    const panel = page.getByRole('tabpanel', { name: 'Case matches', exact: true });
    const matches = panel.getByRole('table', { name: 'complex field table', exact: true });
    await expect(matches).toHaveCount(2);

    const availableWidth = await panel.locator('.mat-mdc-tab-body-content').evaluate((content) => {
      const { paddingLeft, paddingRight } = getComputedStyle(content);
      return content.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    });
    for (const match of await matches.all()) {
      await expect(match.getByRole('cell', { name: 'Grant of Representation' })).toBeVisible();
      const tableWidth = await match.evaluate((table) => table.getBoundingClientRect().width);
      expect(Math.abs(availableWidth - tableWidth), 'Match table should fill the tab content width').toBeLessThanOrEqual(4);
    }
  });
});
