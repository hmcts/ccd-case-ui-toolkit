import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Case File Viewer search and ordering', () => {
  test('exposes the document count as an accessible status when search results change', async ({ page }) => {
    await page.goto('/');
    const folder = page.getByTestId('launcher-mini-app-controls').locator('ccd-case-file-view-folder');
    const search = folder.getByRole('searchbox', { name: 'Search by document name' });

    await expect(folder).toMatchAriaSnapshot(`
      - status: Documents (12)
    `);

    await search.fill('Lager');
    await expect(folder).toMatchAriaSnapshot(`
      - status: Documents (1)
    `);

    await search.fill('No matching document');
    await expect(folder).toMatchAriaSnapshot(`
      - status: Documents (0)
    `);

    await search.clear();
    await expect(folder).toMatchAriaSnapshot(`
      - status: Documents (12)
    `);
  });

  test('finds a named document and restores the category tree when cleared', async ({ page }) => {
    await page.goto('/');
    const viewer = page.getByTestId('launcher-mini-app-controls');
    await viewer.getByRole('searchbox', { name: 'Search by document name' }).fill('Lager');
    await expect(viewer.getByRole('button', { name: 'Lager encyclopedia', exact: true })).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Ale encyclopedia', exact: true })).toHaveCount(0);
    await viewer.getByRole('searchbox', { name: 'Search by document name' }).fill('No matching document');
    await expect(viewer.getByText('No results found', { exact: true })).toBeVisible();
    await expect(viewer.getByRole('treeitem')).toHaveCount(0);
    await viewer.getByRole('searchbox', { name: 'Search by document name' }).clear();
    await expect(viewer.locator('button[aria-label="Beers folder, 3 documents"]')).toBeVisible();
    await viewer.locator('button[aria-label="Beers folder, 3 documents"]').click();
    await expect(viewer.getByRole('button', { name: 'Ale encyclopedia', exact: true })).toBeVisible();
  });

  test('orders the same filtered documents in both directions without losing matches', async ({ page }) => {
    await page.goto('/');
    const viewer = page.getByTestId('launcher-mini-app-controls');
    await viewer.getByRole('searchbox', { name: 'Search by document name' }).fill('encyclopedia');
    await viewer.locator('ccd-case-file-view-folder-sort button').click();
    await page.getByText('A to Z ascending', { exact: true }).click();
    const documents = viewer.locator('button.case-file__node');
    await expect.poll(() => documents.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))).toEqual([
      'Ale encyclopedia', 'Beers encyclopedia', 'Lager encyclopedia'
    ]);
    await viewer.locator('ccd-case-file-view-folder-sort button').click();
    await page.getByText('Z to A descending', { exact: true }).click();
    await expect.poll(() => documents.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))).toEqual([
      'Lager encyclopedia', 'Beers encyclopedia', 'Ale encyclopedia'
    ]);
  });
});
