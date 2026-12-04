import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Case Flags write steps', () => {
  test('selects a flag type and emits a valid selection event', async ({ page }) => {
    await page.goto('/?flags-write=create');
    const writer = page.getByTestId('flag-writer');
    await writer.getByLabel('Step-free access', { exact: true }).check();
    await writer.getByRole('button', { name: 'Continue flag selection' }).click();
    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-value').innerText())).toMatchObject({
      flagType: { flagCode: 'RA0001', name: 'Step-free access' }
    });
    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-event').innerText())).toMatchObject({ errorMessages: [] });
  });

  test('EXUI-4696 uses the case-type service code to load available flag types', async ({ page }) => {
    const requests: string[] = [];
    const serviceFlag = {
      name: 'Service-specific access', flagCode: 'RA0002', Path: ['Party', 'Service-specific access'],
      childFlags: [], flagComment: false, defaultStatus: 'Requested', isParent: false, externallyAvailable: true
    };
    await page.route('**/refdata/location/orgServices?*', (route) => {
      const url = new URL(route.request().url());
      requests.push(url.pathname + url.search);
      return route.fulfill({ json: [{ service_code: 'ABC1' }] });
    });
    await page.route('**/refdata/commondata/caseflags/service-id/ABC1?*', (route) => {
      const url = new URL(route.request().url());
      requests.push(url.pathname + url.search);
      return route.fulfill({ json: { flags: [{ FlagDetails: [{ name: 'Party', childFlags: [serviceFlag] }] }] } });
    });
    await page.goto('/?flags-write=create&flag-service-lookup');

    await expect(page.getByTestId('flag-writer').getByLabel(serviceFlag.name, { exact: true })).toBeVisible();
    expect(requests).toEqual([
      '/refdata/location/orgServices?ccdCaseType=TestCase',
      '/refdata/commondata/caseflags/service-id/ABC1?flag-type=PARTY&welsh-required=Y&available-external-flag=N'
    ]);
  });

  test('updates a requested flag to active with an explanation', async ({ page }) => {
    await page.goto('/?flags-write=update');
    const writer = page.getByTestId('flag-writer');
    await writer.getByLabel('Active', { exact: true }).check();
    await writer.locator('#flagUpdateComment').fill('Access arranged');
    await writer.getByRole('button', { name: 'Validate flag update' }).click();
    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-value').innerText())).toMatchObject({
      status: 'ACTIVE', flagUpdateComment: 'Access arranged', flagComment: 'Needs step-free access'
    });
    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-event').innerText())).toMatchObject({ errorMessages: [] });
  });

  for (const scope of ['case', 'party']) {
    for (const other of [true, false]) {
      test(`EXUI-5378 shows Other descriptions only for Other ${scope} flags (Other=${other})`, async ({ page }) => {
        const query = new URLSearchParams({ 'flags-write': 'translation' });
        if (scope === 'case') {
          query.set('case-level-flag', '');
        }
        if (other) {
          query.set('other-flag', '');
        }
        await page.goto('/?' + query);
        const writer = page.getByTestId('flag-writer');
        const description = writer.getByLabel('Other description', { exact: true });
        const welshDescription = writer.getByLabel('Other description (Welsh)', { exact: true });

        if (other) {
          await expect(description).toBeVisible();
          await expect(welshDescription).toBeVisible();
          await welshDescription.fill('Disgrifiad arall');
        } else {
          await expect(description).toHaveCount(0);
          await expect(welshDescription).toHaveCount(0);
          await expect(writer.getByLabel('Flag comments (Welsh)', { exact: true })).toBeVisible();
        }

        await writer.getByLabel('Reason for change (Welsh)', { exact: true }).fill('Rheswm dros newid');
        await writer.getByRole('button', { name: 'Validate flag translation' }).click();
        const formValue = other
          ? { flagUpdateComment_cy: 'Rheswm dros newid', otherDescription_cy: 'Disgrifiad arall' }
          : { flagUpdateComment_cy: 'Rheswm dros newid' };
        await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-value').innerText())).toMatchObject(formValue);
        await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-event').innerText())).toMatchObject({ errorMessages: [] });
        await expect(writer.locator('ccd-case-flag-summary-list').getByText('Rheswm dros newid', { exact: true })).toBeVisible();
      });
    }
  }
});
