import { expect } from '@playwright/test';
import { test } from '../fixtures/browser';

test.describe('Address and document lifecycle', () => {
  test('dispatches UK and global addresses through the field writer', async ({ page }) => {
    await page.goto('/');
    const uk = page.getByTestId('address-uk-control');
    const global = page.getByTestId('address-global-control');

    await uk.getByRole('textbox', { name: 'Enter a UK postcode' }).fill('SW1A 1AA');
    await uk.getByRole('button', { name: 'Find address' }).click();
    await uk.getByRole('combobox', { name: 'Select an address' }).selectOption({ label: '1 Test Street, London' });
    await expect(uk.getByRole('textbox', { name: 'Address line 1' })).toHaveValue('1 Test Street');
    await expect(uk.getByRole('textbox', { name: 'Town or city' })).toHaveValue('London');
    await expect(uk.getByRole('textbox', { name: 'Country' })).toHaveValue('United Kingdom');
    await expect.poll(async () => JSON.parse(await page.getByTestId('address-document-values').innerText())['address-uk']).toMatchObject({ AddressLine1: '1 Test Street', PostTown: 'London', PostCode: 'SW1A 1AA', Country: 'United Kingdom' });

    await global.getByRole('link', { name: 'I can\'t enter a UK postcode' }).click();
    await global.locator('input[id="_detailAddressLine1"]').fill('42 Global Road');
    await global.locator('input[id="_detailPostTown"]').fill('Paris');
    await global.locator('input[id="_detailCountry"]').fill('France');
    await expect.poll(async () => JSON.parse(await page.getByTestId('address-document-values').innerText())['address-global']).toEqual({
      AddressLine1: '42 Global Road', AddressLine2: '', AddressLine3: '',
      PostTown: 'Paris', County: '', PostCode: '', Country: 'France'
    });
  });

  test('shows an existing document, replaces it through the writer and reports upload failure', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'initial.pdf' })).toBeVisible();
    const upload = page.getByTestId('document-control').locator('#supporting-document');

    await upload.setInputFiles({ name: 'uploaded.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') });
    await expect(page.getByRole('button', { name: 'uploaded.pdf' })).toBeVisible();
    await expect.poll(async () => JSON.parse(await page.getByTestId('address-document-values').innerText())['supporting-document']).toEqual({
      document_url: 'https://document.example/documents/uploaded',
      document_binary_url: 'https://document.example/documents/uploaded/binary',
      document_filename: 'uploaded.pdf'
    });

    await upload.setInputFiles({ name: 'fail.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') });
    await expect(page.getByRole('alert')).toHaveText('Document upload facility is not available at the moment');
    await expect.poll(async () => JSON.parse(await page.getByTestId('address-document-values').innerText())['supporting-document']).toEqual({
      document_url: 'https://document.example/documents/uploaded',
      document_binary_url: 'https://document.example/documents/uploaded/binary',
      document_filename: 'uploaded.pdf'
    });
    await upload.setInputFiles({ name: 'uploaded.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') });
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'uploaded.pdf' })).toBeVisible();
  });

  test('shows upload progress beside the field label and clears it on cancellation', async ({ page }, testInfo) => {
    await page.goto('/');
    // ExUI renders the field label as a block.
    await page.addStyleTag({ content: '.form-label { display: block; }' });
    const document = page.getByTestId('document-control');
    const label = document.locator('label[for="supporting-document"]');
    const status = document.getByRole('status');
    const upload = document.locator('#supporting-document');
    await expect(status).toBeEmpty();

    await upload.setInputFiles({ name: 'pending.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') });
    await expect(status).toMatchAriaSnapshot('- status: Uploading...');
    await expect(upload).toHaveAccessibleName('Supporting document (Optional)');
    await expect(document.getByRole('alert')).toHaveCount(0);

    const labelBox = (await label.boundingBox())!;
    const statusBox = (await status.boundingBox())!;
    expect(statusBox.y).toBeCloseTo(labelBox.y, 0);
    expect(statusBox.x).toBeGreaterThanOrEqual(labelBox.x + labelBox.width);
    await testInfo.attach('Upload status beside the field label', {
      body: await document.screenshot(),
      contentType: 'image/png'
    });

    await document.getByRole('button', { name: 'Cancel upload' }).click();
    await expect(status).toBeEmpty();
  });

  test('keeps upload progress visible when tabbing from a mandatory document field', async ({ page }) => {
    await page.goto('/?mandatory-document');
    const document = page.getByTestId('document-control');
    const upload = document.locator('#supporting-document');
    const status = document.getByRole('status');
    const alert = document.getByRole('alert', { includeHidden: true });

    await upload.press('Tab');
    await expect(alert).toHaveText('File required');

    await upload.setInputFiles({ name: 'pending.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') });
    await expect(status).toHaveText('Uploading...');
    await upload.press('Tab');

    await expect(document.getByRole('button', { name: 'Cancel upload' })).toBeFocused();
    await expect(status).toBeVisible();
    await expect(status).toHaveText('Uploading...');
    await expect(alert).toBeHidden();
  });

  test('binds the secure document hash with its URLs and filename', async ({ page }) => {
    await page.goto('/?secure-document');
    await page.getByTestId('document-control').locator('#supporting-document').setInputFiles({ name: 'secure.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') });
    await expect.poll(async () => JSON.parse(await page.getByTestId('address-document-values').innerText())['supporting-document']).toEqual({
      document_url: 'https://document.example/documents/secure',
      document_binary_url: 'https://document.example/documents/secure/binary',
      document_filename: 'secure.pdf',
      document_hash: 'secure-hash'
    });
  });
});
