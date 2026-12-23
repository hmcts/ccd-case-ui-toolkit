import { expect, type Page } from '@playwright/test';
import { test } from '../fixtures/browser';

async function openComponent(page: Page, component: string, sorting?: 'consumer', language?: 'cy'): Promise<void> {
  const sortingQuery = sorting ? `&sorting=${sorting}` : '';
  const languageQuery = language ? `&language=${language}` : '';
  await page.goto(`/?host=component-coverage&component=${component}${sortingQuery}${languageQuery}`);
}

async function mockWelshTranslations(page: Page): Promise<void> {
  await page.route('**/api/translation/cy*', async (route) => {
    const requestBody = route.request().postDataJSON() as { phrases?: string[] };
    const phrases = requestBody.phrases ?? [];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        translations: Object.fromEntries(
          phrases.map((phrase) => [
            phrase,
            { translation: phrase.includes('${') ? `CY TEMPLATE: ${phrase}` : `CY RESOLVED: ${phrase}` }
          ])
        )
      })
    });
  });
}

test.describe('Interpolation component coverage', () => {
  test('covers case-edit-form label, hint and value rendering', async ({ page }) => {
    await openComponent(page, 'case-edit-form');

    const form = page.getByTestId('usage-case-edit-form');
    await expect(form).toContainText('Edit label for Form value');
    await expect(form).toContainText('Edit hint for Form value');
    await expect(form.locator('input')).toHaveValue('Edit value for ${FormName}');
  });

  test('covers all case-edit-submit check-your-answers and summary call sites', async ({ page }) => {
    await openComponent(page, 'case-edit-submit');

    const submit = page.getByTestId('usage-case-edit-submit');
    await expect(submit).toContainText('Event for ${ContextName}');
    await expect(submit).toContainText('CYA label for Form value');
    await expect(submit).toContainText('Summary label for Form context value');
    await expect(submit).toContainText('Complex label for Form context value');
    await expect(submit.locator('button[type="submit"]')).toContainText('Submit for Form value');
    await expect(submit).toContainText('CYA value for ${FormName}');
    await expect(submit).toContainText('Summary value for ${ContextName}');
  });

  test('covers case-history label, hint and value rendering', async ({ page }) => {
    await openComponent(page, 'case-history');

    const history = page.getByTestId('usage-case-history');
    await expect(history).toContainText('History tab for ${ContextName}');
    await expect(history).toContainText('History label for Context value');
    await expect(history).toContainText('History value for ${ContextName}');
  });

  test('covers label-field interpretation followed by Welsh translation', async ({ page }) => {
    await mockWelshTranslations(page);
    await openComponent(page, 'label-field', undefined, 'cy');

    const label = page.getByTestId('usage-label-field');
    await expect(label).not.toContainText('[Translation in progress]');
    await page.waitForTimeout(500);
    await openComponent(page, 'label-field', undefined, 'cy');
    await expect(label).toContainText('CY RESOLVED: Label component for Form context value');
  });

  test('covers write-complex-field read-only and editable child call sites', async ({ page }) => {
    await openComponent(page, 'write-complex');

    const complex = page.getByTestId('usage-write-complex');
    await expect(complex).toContainText('Component complex label for ${ContextName}');
    await expect(complex).toContainText('Read-only child for Form context value');
    await expect(complex).toContainText('Read-only value for ${ContextName}');
    await expect(complex).toContainText('Editable child for Form context value');
    await expect(complex).toContainText('Editable hint for Form context value');
  });

  test('covers read-complex-field-table child interpretation', async ({ page }) => {
    await openComponent(page, 'read-complex-table');

    const complex = page.getByTestId('usage-read-complex-table');
    await expect(complex).toContainText('Component complex label for ${ContextName}');
    await expect(complex).toContainText('Read-only child for Form context value');
    await expect(complex).toContainText('Read-only value for ${ContextName}');
  });

  test('covers read-complex-field-raw child interpretation', async ({ page }) => {
    await openComponent(page, 'read-complex-raw');

    const complex = page.getByTestId('usage-read-complex-raw').locator('.complex-raw');
    await expect(complex).toContainText('Read-only child for Form context value');
    await expect(complex).toContainText('Read-only value for ${ContextName}');
  });

  for (const sorting of [undefined, 'consumer'] as const) {
    test(`covers search-result value interpolation in ${sorting ?? 'toolkit'} sorting`, async ({ page }) => {
      await openComponent(page, 'search-result', sorting);

      const results = page.getByTestId('usage-search-result');
      await expect(results).toContainText('Result label for Context value');
      await expect(results).toContainText('Result value for Context value');
      await expect(results).toContainText('Draft value for Context value');
      await expect(results).toContainText('DRAFT');
      await expect(results).not.toContainText('${ContextName}');
    });
  }
});
