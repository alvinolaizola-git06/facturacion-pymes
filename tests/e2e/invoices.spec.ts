// Prueba E2E en Chromium real contra PostgreSQL: emitir y cobrar una factura (historia H2.1 y H5.1).
import { expect, test } from '@playwright/test';

test('una persona emite una factura con IVA e IGTF y la marca como pagada', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ávila Factura');

  const concept = `Consultoría E2E ${Date.now()}`;
  await page.getByLabel('Descripción del concepto').fill(concept);
  await page.getByLabel('Precio unitario').fill('200');
  await page.getByRole('button', { name: 'Registrar factura' }).click();

  await expect(page.getByText(concept)).toBeVisible();

  const markPaidBtn = page.getByRole('button', { name: `Marcar pagada ${concept}` });
  await expect(markPaidBtn).toBeVisible();
  await markPaidBtn.click();

  await expect(page.locator('.pill-pagada').first()).toHaveText('PAGADA');
});

test('muestra alerta accesible si la descripción del concepto está vacía', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Descripción del concepto').fill('   ');
  await page.getByRole('button', { name: 'Registrar factura' }).click();
  await expect(page.getByRole('alert')).toHaveText('La descripción del concepto es obligatoria');
});
