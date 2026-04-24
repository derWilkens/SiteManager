import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should show login page by default', async ({ page }) => {
    await page.goto('/');
    
    // Check for title or logo
    await expect(page.getByRole('heading', { name: 'SiteManager' })).toBeVisible();
    
    // Check for login card
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible();
    await expect(page.getByPlaceholder('name@firma.de')).toBeVisible();
  });

  test('should toggle between login and signup', async ({ page }) => {
    await page.goto('/');
    
    // Click on "Noch kein Konto? Hier registrieren"
    await page.getByRole('button', { name: 'Noch kein Konto? Hier registrieren' }).click();
    
    // Should now show signup
    await expect(page.getByRole('heading', { name: 'Konto erstellen' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Registrieren' })).toBeVisible();
    
    // Switch back
    await page.getByRole('button', { name: 'Bereits ein Konto? Hier anmelden' }).click();
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible();
  });
});
