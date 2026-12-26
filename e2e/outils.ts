import { expect, Page } from '@playwright/test';

export const ADMIN = { email: 'admin@creditsim.com', mdp: 'Admin1234!' };
export const GESTIONNAIRE = { email: 'gestionnaire@creditsim.com', mdp: 'Gestion1234!' };

/** Données uniques à chaque exécution pour ne jamais entrer en conflit avec la base. */
export function unClientUnique(prefixe: string) {
  const s = `${Date.now()}`.slice(-8);
  return {
    nom: `Test${prefixe}`,
    prenom: `E2E${s}`,
    email: `${prefixe.toLowerCase()}.${s}@e2e.test`,
    mdp: 'Secret123',
    cin: `E${prefixe.slice(0, 3).toUpperCase()}${s}`,
    telephone: '0612345678',
    adresse: 'Casablanca',
    naissance: '1990-05-10',
  };
}

export async function connecter(page: Page, email: string, mdp: string): Promise<void> {
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(mdp);
  await page.getByRole('button', { name: /se connecter|connexion/i }).first().click();
  await expect(page.getByRole('button', { name: 'Déconnexion' })).toBeVisible();
}

export async function deconnecter(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await expect(page.getByRole('link', { name: 'Connexion' })).toBeVisible();
}

export async function inscrire(page: Page, c: ReturnType<typeof unClientUnique>): Promise<void> {
  await page.goto('/inscription');
  await page.locator('#nom').fill(c.nom);
  await page.locator('#prenom').fill(c.prenom);
  await page.locator('#cin').fill(c.cin);
  await page.locator('#dateNaissance').fill(c.naissance);
  await page.locator('#telephone').fill(c.telephone);
  await page.locator('#adresse').fill(c.adresse);
  await page.locator('#email').fill(c.email);
  await page.locator('#motDePasse').fill(c.mdp);
  await page.locator('form button[type=submit]').click();
  await expect(page).toHaveURL(/\/client\/demandes/);
}

export async function deposerDemande(page: Page, montant = 50000, duree = 60, revenus = 15000): Promise<void> {
  await page.goto('/client/demandes/nouvelle');
  await page.locator('#montant').fill(String(montant));
  await page.locator('#dureeMois').fill(String(duree));
  await page.locator('#revenusMensuels').fill(String(revenus));
  await page.locator('#chargesMensuelles').fill('0');
  await page.locator('#situationPro').selectOption({ index: 0 });
  await page.locator('form button[type=submit]').click();
  // L'IA analyse en arrière-plan : page « demande en cours de traitement », puis bouton vers la décision de l'IA.
  await expect(page).toHaveURL(/\/client\/demandes\/\d+(\/analyse)?$/);
  if (page.url().endsWith('/analyse')) {
    await expect(page.getByText('Votre demande a bien été reçue').or(page.locator('#voir-decision'))).toBeVisible();
    await page.locator('#voir-decision').click({ timeout: 120_000 });
  }
  await expect(page).toHaveURL(/\/client\/demandes\/\d+$/);
}
