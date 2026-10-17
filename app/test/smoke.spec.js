import { test, expect } from '@playwright/test';

// Percorso livello 0 -> 1 -> 2 -> lettura (collaudatore.md). Emula
// prefers-reduced-motion: reduce prima di ogni navigazione — con REDUCED=true
// il loop rAF non parte e i nodi restano fermi alle posizioni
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
    // SEO (spec 2026-10-17-seo-di-base.md): la testa scritta dalla build da site.json
    await expect(page).toHaveTitle('Juga Space | Giulia Galizzi | Creative Technologist');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://jugaspace.xyz/');
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(ld['@graph'].find(n => n['@type'] === 'Person').address.addressLocality).toBe('Bergamo');
    const stage = page.locator('#stage');
    await expect(stage).toBeVisible();
    await page.screenshot({ path: `test-results/screenshots/${testInfo.project.name}-0-logo.png` });

    // livello 0 -> 1: hubNode/logoNode è sempre al centro della scena (CENTER = W/2, H/2),
    // a qualunque livello — è l'unico punto di click stabile indipendente dal tuning.
    const box = await stage.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByText('VJ', { exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/screenshots/${testInfo.project.name}-1-costellazione.png` });

    // livello 1 -> 2: click sull'etichetta "VJ". pointer-events:none sulla label (labelLayer)
    // fa passare l'evento al cerchio di tocco sottostante (hitLayer): è voluto, quindi
    // force:true salta il controllo di Playwright che vorrebbe la label stessa a ricevere il click.
    // Il primo progetto di VJ (content/site.json) è Game Over, che in lettura è un video.
    await page.getByText('VJ', { exact: true }).click({ force: true });
    await expect(page.locator('#read-title')).toHaveText('Game Over');
    await expect(page.locator('.read-video')).toBeVisible();
    await page.screenshot({ path: `test-results/screenshots/${testInfo.project.name}-2-lettura.png` });

    expect(consoleErrors, `errori console: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(failedRequests, `richieste di rete fallite: ${failedRequests.join('; ')}`).toEqual([]);
  });
});
