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

  test('EXUI-5378 shows Other-only descriptions and EXUI-5288 captures the Welsh change reason', async ({ page }) => {
    await page.goto('/?flags-write=translation&other-flag');
    const writer = page.getByTestId('flag-writer');

    await expect(writer.getByLabel('Other description', { exact: true })).toBeVisible();
    await expect(writer.getByLabel('Other description (Welsh)', { exact: true })).toBeVisible();
    await writer.getByLabel('Other description (Welsh)', { exact: true }).fill('Disgrifiad arall');
    await expect(writer.getByLabel('Reason for change (Welsh)', { exact: true })).toBeVisible();
    await writer.getByLabel('Reason for change (Welsh)', { exact: true }).fill('Rheswm dros newid');
    await writer.getByRole('button', { name: 'Validate flag translation' }).click();

    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-value').innerText())).toMatchObject({
      otherDescription_cy: 'Disgrifiad arall', flagUpdateComment_cy: 'Rheswm dros newid'
    });
    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-event').innerText())).toMatchObject({ errorMessages: [] });
    await expect(writer.locator('ccd-case-flag-summary-list').getByText('Rheswm dros newid', { exact: true })).toBeVisible();
  });

  test('EXUI-5378 omits Other description fields for non-Other flags', async ({ page }) => {
    await page.goto('/?flags-write=translation&case-level-flag');
    const writer = page.getByTestId('flag-writer');

    await expect(writer.getByLabel('Other description', { exact: true })).toHaveCount(0);
    await expect(writer.getByLabel('Other description (Welsh)', { exact: true })).toHaveCount(0);
    await expect(writer.getByLabel('Flag comments (Welsh)', { exact: true })).toBeVisible();
    await expect(writer.getByLabel('Reason for change (Welsh)', { exact: true })).toBeVisible();
    await writer.getByLabel('Reason for change (Welsh)', { exact: true }).fill('Rheswm dros newid');
    await writer.getByRole('button', { name: 'Validate flag translation' }).click();

    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-value').innerText())).toMatchObject({
      flagUpdateComment_cy: 'Rheswm dros newid'
    });
    await expect(writer.locator('ccd-case-flag-summary-list').getByText('Rheswm dros newid', { exact: true })).toBeVisible();
    await expect.poll(async () => JSON.parse(await writer.getByTestId('flag-writer-event').innerText())).toMatchObject({ errorMessages: [] });
  });
});
