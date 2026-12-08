import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Linked Cases proposed changes', () => {
  test('proposes a case with an exact reference and reason, then removes it', async ({ page }) => {
    await page.goto('/?linked-write');
    const writer = page.getByTestId('linked-case-writer');
    await writer.locator('#width-20').fill('2222-3333-4444-5555');
    await writer.getByLabel('Case consolidated', { exact: true }).check();
    await writer.getByRole('button', { name: 'Propose case link' }).click();
    await expect(writer.getByRole('row', { name: /Related evidence case/ })).toContainText('Case consolidated');
    await expect.poll(async () => JSON.parse(await writer.getByTestId('linked-case-payload').innerText())).toEqual([
      { id: '2222333344445555', value: { CaseReference: '2222333344445555', CaseType: 'TestCase',
        CreatedDateTime: expect.any(String), ReasonForLink: [{ value: { Reason: 'CLRC015', OtherDescription: '' } }] } }
    ]);
    await writer.getByText('Remove', { exact: true }).click();
    await expect(writer.getByTestId('linked-case-payload')).toHaveText('[]');
    await expect(writer.getByRole('row', { name: /Related evidence case/ })).toHaveCount(0);
  });

  test('loads linked-case reasons for the current case type service', async ({ page }) => {
    let servicesRequest: URL;
    let reasonsRequest: URL;

    await page.route('**/refdata/location/orgServices?*', async (route) => {
      servicesRequest = new URL(route.request().url());
      await route.fulfill({
        json: [{ service_code: 'LINKED_CASE_TEST_SERVICE' }]
      });
    });
    await page.route('**/lov/categories/CaseLinkingReasonCode?*', async (route) => {
      reasonsRequest = new URL(route.request().url());
      await route.fulfill({
        json: {
          list_of_values: [{
            key: 'CLRC015',
            value_en: 'Case consolidated',
            value_cy: '',
            lov_order: 1,
            category_key: 'CaseLinkingReasonCode',
            hint_text_en: '',
            hint_text_cy: '',
            parent_category: '',
            parent_key: '',
            active_flag: 'Y'
          }]
        }
      });
    });

    await page.goto('/?linked-write=consumer');

    const writer = page.getByTestId('linked-case-writer');
    await expect(writer.getByTestId('linked-case-reasons')).toContainText('Case consolidated');
    expect(servicesRequest!.searchParams.get('ccdCaseType')).toBe('TestCase');
    expect(reasonsRequest!.searchParams.get('serviceId')).toBe('LINKED_CASE_TEST_SERVICE');
  });
});
