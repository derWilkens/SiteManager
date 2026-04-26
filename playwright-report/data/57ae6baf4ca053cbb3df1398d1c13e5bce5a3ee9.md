# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: login.spec.ts >> Login Functionality >> should login successfully with provided credentials and verify visually
- Location: tests\login.spec.ts:19:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('h3').filter({ hasText: 'Meine Projekte' })
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('h3').filter({ hasText: 'Meine Projekte' })

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e6]: SM
      - heading "SiteManager" [level=1] [ref=e7]
  - main [ref=e8]:
    - generic [ref=e10]:
      - generic [ref=e12]:
        - heading "Anmelden" [level=2] [ref=e13]
        - paragraph [ref=e14]: Bitte melden Sie sich an, um auf Ihre Projekte zuzugreifen.
      - generic [ref=e15]:
        - generic [ref=e16]:
          - text: E-Mail Adresse
          - generic [ref=e17]:
            - generic:
              - img
            - textbox "name@firma.de" [ref=e18]
        - generic [ref=e19]:
          - text: Passwort
          - generic [ref=e20]:
            - generic:
              - img
            - textbox "••••••••" [ref=e21]
        - button "Mit Supabase Anmelden" [ref=e22]
      - button "Noch kein Konto? Hier registrieren" [ref=e24]
```

# Test source

```ts
  1  | import fs from 'fs';
  2  | import { test, expect } from '@playwright/test';
  3  | 
  4  | test.describe('Login Functionality', () => {
  5  |   test.beforeEach(async ({ page }) => {
  6  |     // Navigiere zur App und melde ab (bereinigt stale Sessions vom Browser-Storage)
  7  |     // Dies verhindert 429-Fehler durch unnötige Token-Refreshes bei Wiederholungsläufen
  8  |     await page.goto('/');
  9  |     await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  10 | 
  11 |     // Wenn der User eingeloggt ist, abmelden
  12 |     const logoutBtn = page.getByTitle('Abmelden');
  13 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  14 |       await logoutBtn.click();
  15 |       await expect(page.getByPlaceholder('name@firma.de')).toBeVisible({ timeout: 8000 });
  16 |     }
  17 |   });
  18 | 
  19 |   test('should login successfully with provided credentials and verify visually', async ({ page }) => {
  20 |     // Browser-Logs für Debugging erfassen
  21 |     page.on('console', msg => {
  22 |       if (msg.type() === 'error') console.error(`BROWSER ERROR: ${msg.text()}`);
  23 |     });
  24 |     page.on('pageerror', err => console.error('BROWSER PAGE ERROR:', err.message));
  25 | 
  26 |     // Zur Login-Seite navigieren
  27 |     await page.goto('/');
  28 |     await expect(page.getByPlaceholder('name@firma.de')).toBeVisible({ timeout: 10000 });
  29 | 
  30 |     // Credentials eingeben
  31 |     await page.getByPlaceholder('name@firma.de').fill('1@derWilkens.de');
  32 |     await page.getByPlaceholder('••••••••').fill('Wilkens:)1');
  33 | 
  34 |     // Login auslösen und auf URL-Weiterleitung warten
  35 |     await page.getByRole('button', { name: 'Mit Supabase Anmelden' }).click();
  36 | 
  37 |     // Primäre Assertion: URL-Weiterleitung zum Dashboard (robuster als Text-Suche)
  38 |     try {
  39 |       await page.waitForURL('**/dashboard', { timeout: 15000 });
  40 |     } catch (e) {
  41 |       const html = await page.content();
  42 |       fs.writeFileSync('debug-failure.html', html);
  43 |       throw e;
  44 |     }
  45 | 
  46 |     // Dashboard-Sidebar muss sichtbar sein (Nachweis: Benutzer sieht "Meine Projekte")
> 47 |     await expect(page.locator('h3', { hasText: 'Meine Projekte' })).toBeVisible({ timeout: 10000 });
     |                                                                     ^ Error: expect(locator).toBeVisible() failed
  48 | 
  49 |     // Nachweis: Karte ODER Projekt-Ersteller ist für den User sichtbar (je nach Projektstand)
  50 |     // .first() verhindert strict-mode-Fehler wenn beide Elemente gleichzeitig im DOM sind
  51 |     const mapContainer = page.locator('.leaflet-container');
  52 |     const projectCreator = page.locator('h2', { hasText: 'Neues Projekt anlegen' });
  53 |     await expect(mapContainer.or(projectCreator).first()).toBeVisible({ timeout: 15000 });
  54 | 
  55 |     // Visueller Screenshot-Test
  56 |     await page.waitForTimeout(1500);
  57 |     await expect(page).toHaveScreenshot('dashboard-page.png', { fullPage: true });
  58 |   });
  59 | });
  60 | 
```