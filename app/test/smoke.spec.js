import { test, expect } from '@playwright/test';

// Percorso livello 0 -> 1 -> 2 -> lettura (collaudatore.md). Emula
// prefers-reduced-motion: reduce prima di ogni navigazione — con REDUCED=true
// il loop rAF non parte (main.js:1094) e i nodi restano fermi alle posizioni
// base, altrimenti il galleggiamento renderebbe le coordinate dei click
// impredicibili.
test.describe('percorso completo', () => {
  test('livello 0 -> 1 -> 2 -> lettura, nessun errore console/rete', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const consoleErrors = [];
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    const failedRequests = [];
    page.on('requestfailed', req => failedRequests.push(`${req.url()} — ${req.failure()?.errorText}`));

    await page.goto('/');
    const stage = page.locator('#stage');
    await expect(stage).toBeVisible();
    await page.screenshot({ path: `test-results/screenshots/${testInfo.project.name}-0-logo.png` });

    // livello 0 -> 1: hubNode/logoNode è sempre al centro della scena (CENTER = W/2, H/2),
    // a qualunque livello — è l'unico punto di click stabile indipendente dal tuning.
    const box = await stage.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByText('Motion', { exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/screenshots/${testInfo.project.name}-1-costellazione.png` });

    // livello 1 -> 2: click sull'etichetta "Motion". pointer-events:none sulla label
    // (main.js:364) fa passare l'evento al hitEl sottostante (main.js:853): è voluto,
    // quindi force:true salta il controllo di Playwright che vorrebbe la label stessa
    // a ricevere il click.
    await page.getByText('Motion', { exact: true }).click({ force: true });
    await expect(page.locator('#read-title')).toHaveText('Ble Ble');
    await expect(page.locator('#read-img')).toBeVisible();
    await page.screenshot({ path: `test-results/screenshots/${testInfo.project.name}-2-lettura.png` });

    expect(consoleErrors, `errori console: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(failedRequests, `richieste di rete fallite: ${failedRequests.join('; ')}`).toEqual([]);
  });
});
