import fs from 'fs';
import { test, expect } from '@playwright/test';

test.describe('Login Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Navigiere zur App und melde ab (bereinigt stale Sessions vom Browser-Storage)
    // Dies verhindert 429-Fehler durch unnötige Token-Refreshes bei Wiederholungsläufen
    await page.goto('/');
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});

    // Wenn der User eingeloggt ist, abmelden
    const logoutBtn = page.getByTitle('Abmelden');
    if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await logoutBtn.click();
      await expect(page.getByPlaceholder('name@firma.de')).toBeVisible({ timeout: 8000 });
    }
  });

  test('should login successfully with provided credentials and verify visually', async ({ page }) => {
    // Browser-Logs für Debugging erfassen
    page.on('console', msg => {
      if (msg.type() === 'error') console.error(`BROWSER ERROR: ${msg.text()}`);
    });
    page.on('pageerror', err => console.error('BROWSER PAGE ERROR:', err.message));

    // Zur Login-Seite navigieren
    await page.goto('/');
    await expect(page.getByPlaceholder('name@firma.de')).toBeVisible({ timeout: 10000 });

    // Credentials eingeben
    await page.getByPlaceholder('name@firma.de').fill('1@derWilkens.de');
    await page.getByPlaceholder('••••••••').fill('Wilkens:)1');

    // Login auslösen und auf URL-Weiterleitung warten
    await page.getByRole('button', { name: 'Mit Supabase Anmelden' }).click();

    // Primäre Assertion: URL-Weiterleitung zum Dashboard (robuster als Text-Suche)
    try {
      await page.waitForURL('**/dashboard', { timeout: 15000 });
    } catch (e) {
      const html = await page.content();
      fs.writeFileSync('debug-failure.html', html);
      throw e;
    }

    // Dashboard-Sidebar muss sichtbar sein (Nachweis: Benutzer sieht "Meine Projekte")
    await expect(page.locator('h3', { hasText: 'Meine Projekte' })).toBeVisible({ timeout: 10000 });

    // Nachweis: Karte ODER Projekt-Ersteller ist für den User sichtbar (je nach Projektstand)
    // .first() verhindert strict-mode-Fehler wenn beide Elemente gleichzeitig im DOM sind
    const mapContainer = page.locator('.leaflet-container');
    const projectCreator = page.locator('h2', { hasText: 'Neues Projekt anlegen' });
    await expect(mapContainer.or(projectCreator).first()).toBeVisible({ timeout: 15000 });

    // Visueller Screenshot-Test
    await page.waitForTimeout(1500);
    await expect(page).toHaveScreenshot('dashboard-page.png', { fullPage: true });
  });
});
