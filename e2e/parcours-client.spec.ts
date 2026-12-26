import { expect, test } from '@playwright/test';
import { connecter, deconnecter, deposerDemande, inscrire, unClientUnique } from './outils';

test.describe('Parcours client', () => {
  const client = unClientUnique('Client');

  test('la page d’accueil propose de créer un compte ou de se connecter', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('crédit');
    await expect(page.getByRole('link', { name: 'Créer un compte' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Se connecter' }).first()).toBeVisible();
  });

  test('un mot de passe incorrect affiche une erreur', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#email').fill('inconnu@creditsim.com');
    await page.locator('#password').fill('mauvais-mot-de-passe');
    await page.locator('form button[type=submit]').click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('un visiteur non connecté est renvoyé hors des pages client', async ({ page }) => {
    await page.goto('/client/demandes');
    await expect(page).not.toHaveURL(/\/client\/demandes/);
  });

  test('inscription, dépôt d’une demande, résultat et téléchargement du PDF', async ({ page }) => {
    await inscrire(page, client);
    await expect(page.getByRole('heading', { name: 'Mes demandes de crédit' })).toBeVisible();

    await deposerDemande(page, 50000, 60, 15000);
    await expect(page.getByRole('heading', { name: /Demande n°\d+/ })).toBeVisible();
    await expect(page.getByText('En étude').first()).toBeVisible();

    const telechargement = page.waitForEvent('download');
    await page.getByRole('button', { name: /Télécharger mes informations/ }).click();
    const fichier = await telechargement;
    expect(fichier.suggestedFilename().toLowerCase()).toContain('.pdf');
  });

  test("la cloche signale que l'analyse de l'IA est terminée", async ({ page }) => {
    await connecter(page, client.email, client.mdp);
    await expect(page.locator('#badge-notifications')).toBeVisible();
    await page.locator('#bouton-notifications').click();
    await expect(page.locator('#panneau-notifications')).toContainText("L'analyse de l'IA de votre demande");
    await page.locator('.notif-ligne').first().click();
    await expect(page).toHaveURL(/\/client\/demandes\/\d+$/);
    await expect(page.locator('#badge-notifications')).toHaveCount(0);
    await deconnecter(page);
  });

  test('la demande déposée apparaît dans « Mes demandes »', async ({ page }) => {
    await connecter(page, client.email, client.mdp);
    await page.getByRole('link', { name: 'Mes demandes' }).click();
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText('50');
    await deconnecter(page);
  });

  test('le formulaire refuse un montant trop faible', async ({ page }) => {
    await connecter(page, client.email, client.mdp);
    await page.goto('/client/demandes/nouvelle');
    await page.locator('#montant').fill('100');
    await page.locator('#dureeMois').fill('60');
    await page.locator('#revenusMensuels').fill('15000');
    await page.locator('form button[type=submit]').click();
    await expect(page).toHaveURL(/\/client\/demandes\/nouvelle/);
    await expect(page.locator('#montant')).toHaveClass(/is-invalid/);
  });

  test('un client ne peut pas ouvrir l’espace gestionnaire ni l’espace admin', async ({ page }) => {
    await connecter(page, client.email, client.mdp);
    await page.goto('/gestionnaire/demandes');
    await expect(page).not.toHaveURL(/\/gestionnaire/);
    await page.goto('/admin/utilisateurs');
    await expect(page).not.toHaveURL(/\/admin/);
  });
});
