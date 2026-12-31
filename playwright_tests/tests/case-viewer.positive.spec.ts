import { expect, Page } from '@playwright/test';
import { test } from '../fixtures/browser';

async function applyManageCasesTableStyles(page: Page): Promise<void> {
  // The toolkit host does not load the Manage Cases stylesheets.
  await page.addStyleTag({ content: `
    .grid-row { overflow: hidden; margin: 0 -15px; }
    .column-one-half, .column-full { box-sizing: border-box; float: left; padding: 0 15px; }
    .column-one-half { width: 50%; }
    .column-full { width: 100%; }
    table:not(.govuk-table) { border-collapse: collapse; border-spacing: 0; }
    table:not(.govuk-table) :is(th, td) { padding: 10px 20px 10px 0; }
    table:not(.govuk-table) :is(th, td):last-child { padding-right: 0; }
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
}

test.describe('Case viewer', () => {
  test('lays out the 300px Next step dropdown between its label and the Go button', async ({ page }) => {
    await page.goto('/cases/case-details/PROBATE/GrantOfRepresentation/1111222233334444?host=case-viewer');
    // Manage Cases applies this spacing globally to CCD dropdowns.
    await page.addStyleTag({ content: '.ccd-dropdown { margin: 0 0 30px 0; }' });

    const trigger = page.locator('ccd-event-trigger');
    const dropdown = trigger.getByRole('combobox', { name: 'Next step' });
    const label = trigger.getByText('Next step', { exact: true });
    const go = trigger.getByRole('button', { name: 'Go', exact: true });

    await expect(dropdown).toHaveCSS('width', '300px');
    await expect(dropdown.locator('option:checked')).toHaveText('Handle supplementary evidence');
    await expect(go).toBeEnabled();

    const [labelBox, dropdownBox, goBox] = await Promise.all([label.boundingBox(), dropdown.boundingBox(), go.boundingBox()]);
    expect(labelBox!.x + labelBox!.width).toBeLessThan(dropdownBox!.x);
    expect(dropdownBox!.x + dropdownBox!.width).toBeLessThan(goBox!.x);
    const dropdownCenter = dropdownBox!.y + dropdownBox!.height / 2;
    expect(Math.abs(labelBox!.y + labelBox!.height / 2 - dropdownCenter)).toBeLessThan(1);
    expect(Math.abs(goBox!.y + goBox!.height / 2 - dropdownCenter)).toBeLessThan(1);
  });

  test('Case matches tables fill the tab with short match records', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/cases/case-details/PROBATE/GrantOfRepresentation/1111222233334444?host=case-viewer');

    await applyManageCasesTableStyles(page);
    await page.addStyleTag({ content: 'table:not(.govuk-table) { width: 100%; }' });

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

  test('ECM Hearings fills the case-details tab before and after expanding a hearing', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/cases/case-details/EMPLOYMENT/ET_EnglandWales/1111222233334444?host=case-viewer');
    await applyManageCasesTableStyles(page);

    await page.getByRole('tab', { name: 'ECM Hearings', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'ECM Hearings', exact: true });
    const hearings = panel.getByRole('table', { name: 'complex panel table', exact: true });
    const details = panel.getByRole('table', { name: 'complex panel table expanded', exact: true });
    await expect(hearings).toBeVisible();
    await expect(details).toBeHidden();

    const availableWidth = await panel.locator('.mat-mdc-tab-body-content').evaluate((content) => {
      const { paddingLeft, paddingRight } = getComputedStyle(content);
      return content.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    });
    expect(Math.abs((await hearings.boundingBox())!.width - availableWidth)).toBeLessThanOrEqual(4);

    await hearings.getByRole('cell', { name: 'Newcastle CFT', exact: true }).click();
    await expect(details.getByText('Hybrid', { exact: true })).toBeVisible();
    expect(Math.abs((await hearings.boundingBox())!.width - availableWidth)).toBeLessThanOrEqual(4);
  });

  test('Claimant details and address fill the tab alongside a labelled documents table', async ({ page }) => {
    await page.setViewportSize({ width: 2400, height: 900 });
    await page.goto('/cases/case-details/EMPLOYMENT/ET_EnglandWales/1111222233334444?host=case-viewer');
    await applyManageCasesTableStyles(page);
    await page.addStyleTag({ content: 'table:not(.govuk-table) { width: 100%; }' });

    await page.getByRole('tab', { name: 'Claimant', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Claimant', exact: true });
    const content = panel.locator('.mat-mdc-tab-body-content');
    const tabBounds = await content.evaluate((element) => {
      const { left, right } = element.getBoundingClientRect();
      const { paddingLeft, paddingRight } = getComputedStyle(element);
      return { left: left + parseFloat(paddingLeft), right: right - parseFloat(paddingRight) };
    });
    const details = panel.getByRole('table', { name: 'complex field table', exact: true });
    await expect(details).toHaveCount(2);
    await expect(details.filter({ hasText: 'Alex' })).toBeVisible();
    await expect(details.filter({ hasText: '1 Example Street' })).toBeVisible();
    for (const table of await details.all()) {
      const bounds = (await table.boundingBox())!;
      expect(Math.abs(bounds.x - tabBounds.left)).toBeLessThanOrEqual(4);
      expect(Math.abs(bounds.x + bounds.width - tabBounds.right), 'Details and address should span both columns').toBeLessThanOrEqual(4);
    }

    const documentsLabel = panel.getByRole('rowheader', { name: 'Claimant Documents', exact: true });
    const documents = panel.getByRole('table', { name: 'complex panel table', exact: true });
    await expect(documents.getByRole('cell', { name: 'Example claim.pdf', exact: true })).toBeVisible();
    const [labelBounds, documentBounds] = await Promise.all([documentsLabel.boundingBox(), documents.boundingBox()]);
    expect(documentBounds!.x).toBeGreaterThanOrEqual(labelBounds!.x + labelBounds!.width);
    expect(Math.abs(documentBounds!.x + documentBounds!.width - tabBounds.right)).toBeLessThanOrEqual(4);
  });
});
