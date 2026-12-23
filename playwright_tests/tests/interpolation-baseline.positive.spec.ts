import { expect, type Page } from '@playwright/test';
import { test } from '../fixtures/browser';

async function mockWelshTranslations(page: Page): Promise<void> {
  await page.route('**/api/translation/cy*', async (route) => {
    const requestBody = route.request().postDataJSON() as { phrases?: string[] };
    const phrases = requestBody.phrases ?? [];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        translations: Object.fromEntries(
          phrases.map((phrase) => [phrase, { translation: `Welsh ${phrase}` }])
        )
      })
    });
  });
}

test.describe('Interpolation baseline', () => {
  test('resolves labels, hints, values, deep paths, collections, clones and missing values', async ({ page }) => {
    await page.goto('/?host=interpolation');

    await expect(page.getByTestId('interpolation-label')).toContainText('Label for Context value');

    const writeField = page.getByTestId('interpolation-write');
    await expect(writeField).toContainText('Write label for Form value');
    await expect(writeField).toContainText('Write hint for Form value');

    const readField = page.getByTestId('interpolation-read');
    await expect(readField).toContainText('Read label for Context value');
    await expect(readField).toContainText('Read value for Context value');

    const deepField = page.getByTestId('interpolation-deep');
    await expect(deepField).toContainText('Deep label for SW1A 1AA');
    await expect(deepField).toContainText('Deep value for SW1A 1AA');

    const collectionField = page.getByTestId('interpolation-collection');
    await expect(collectionField).toContainText('First item, Second item');

    await expect(page.getByTestId('interpolation-clone-a')).toContainText('Clone A First clone value');
    await expect(page.getByTestId('interpolation-clone-b')).toContainText('Clone B Second clone value');

    const disabledField = page.getByTestId('interpolation-disabled');
    await expect(disabledField).toContainText('Disabled label Disabled form value');
    await expect(disabledField).toContainText('Disabled value Disabled form value');

    const noCacheField = page.getByTestId('interpolation-no-cache');
    await expect(noCacheField).toContainText('No cache Context value');
    await expect(noCacheField).not.toContainText('[NOCACHE]');

    const missingField = page.getByTestId('interpolation-missing');
    await expect(missingField).toContainText('Missing');
    await expect(missingField).not.toContainText('${MissingValue}');
  });

  test('translates the source phrase before preserving interpolation values', async ({ page }) => {
    await mockWelshTranslations(page);
    await page.goto('/?host=interpolation');

    await page.getByTestId('language-welsh').click();

    await expect(page.getByTestId('interpolation-label')).toContainText('Welsh Label for Context value');
    await expect(page.getByTestId('interpolation-write')).toContainText('Welsh Write label for Form value');
    await expect(page.getByTestId('interpolation-write')).toContainText('Welsh Write hint for Form value');
    await expect(page.getByTestId('interpolation-read')).toContainText('Welsh Read label for Context value');
    await expect(page.getByTestId('interpolation-deep')).toContainText('Welsh Deep label for SW1A 1AA');
    await expect(page.getByTestId('interpolation-no-cache')).toContainText('Welsh No cache Context value');

    await page.getByTestId('language-english').click();
    await expect(page.getByTestId('interpolation-label')).toContainText('Label for Context value');
    await expect(page.getByTestId('interpolation-label')).not.toContainText('Welsh');
  });
});
