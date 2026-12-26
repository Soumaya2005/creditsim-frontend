import { expect, test } from '@playwright/test';
import { ADMIN, connecter, unClientUnique } from './outils';

test.describe('Parcours administrateur', () => {
  const client = unClientUnique('Admin');
  const autre = unClientUnique('Autre');

  test.beforeEach(async ({ page }) => {
    await connecter(page, ADMIN.email, ADMIN.mdp);
  });

  test('l’admin ajoute un client puis le retrouve avec la recherche', async ({ page }) => {
    await page.goto('/admin/utilisateurs');
    await page.getByRole('button', { name: '+ Ajouter un client' }).click();
    await page.locator('#nc-nom').fill(client.nom);
    await page.locator('#nc-prenom').fill(client.prenom);
    await page.locator('#nc-cin').fill(client.cin);
    await page.locator('#nc-naissance').fill(client.naissance);
    await page.locator('#nc-tel').fill(client.telephone);
    await page.locator('#nc-adresse').fill(client.adresse);
    await page.locator('#nc-email').fill(client.email);
    await page.locator('#nc-mdp').fill(client.mdp);
    await page.getByRole('button', { name: 'Ajouter le client' }).click();

    await expect(page.getByRole('status')).toBeVisible();
    await page.getByLabel('Rechercher').fill(client.cin);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText(client.nom);
  });

  test('l’admin refuse un deuxième client avec le même e-mail', async ({ page }) => {
    await page.goto('/admin/utilisateurs');
    await page.getByRole('button', { name: '+ Ajouter un client' }).click();
    await page.locator('#nc-nom').fill('Doublon');
    await page.locator('#nc-prenom').fill('Test');
    await page.locator('#nc-cin').fill(`D${autre.cin}`);
    await page.locator('#nc-naissance').fill(client.naissance);
    await page.locator('#nc-tel').fill(client.telephone);
    await page.locator('#nc-email').fill(client.email);
    await page.locator('#nc-mdp').fill(client.mdp);
    await page.getByRole('button', { name: 'Ajouter le client' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
  });

  test('l’admin consulte la fiche d’un client puis modifie son téléphone', async ({ page }) => {
    await page.goto('/admin/utilisateurs');
    await page.getByLabel('Rechercher').fill(client.cin);
    await page.getByRole('button', { name: 'Voir' }).click();
    await expect(page.getByRole('dialog')).toContainText(client.prenom);
    await page.getByRole('button', { name: 'Modifier' }).last().click();

    await page.locator('#mc-tel').fill('0699887766');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.locator('tbody')).toContainText('0699887766');
  });

  test('l’admin ajoute un compte gestionnaire', async ({ page }) => {
    const s = `${Date.now()}`.slice(-8);
    await page.goto('/admin/utilisateurs');
    await page.getByRole('button', { name: 'Gestionnaires et administrateurs' }).click();
    await page.getByRole('button', { name: '+ Ajouter un compte' }).click();
    await page.locator('#u-nom').fill('Gestionnaire');
    await page.locator('#u-prenom').fill(`E2E${s}`);
    await page.locator('#u-email').fill(`gest.${s}@e2e.test`);
    await page.locator('#u-mdp').fill('Secret123');
    await page.locator('#u-role').selectOption('GESTIONNAIRE');
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.locator('tbody')).toContainText(`gest.${s}@e2e.test`);
  });

  test('l’admin ajoute une demande pour un client existant', async ({ page }) => {
    await page.goto('/admin/demandes');
    await page.getByRole('button', { name: '+ Ajouter une demande' }).click();
    await page.getByRole('button', { name: 'Client existant' }).click();
    const option = page.locator('#a-client option', { hasText: client.cin });
    await page.locator('#a-client').selectOption({ label: (await option.textContent())?.trim() ?? '' });
    await page.locator('#d-montant').fill('80000');
    await page.locator('#d-duree').fill('48');
    await page.locator('#d-revenus').fill('20000');
    await page.locator('#d-charges').fill('1000');
    await page.getByRole('button', { name: /Créer|Ajouter la demande|Enregistrer/ }).last().click();

    await expect(page.getByRole('status')).toBeVisible();
    await page.getByLabel('Rechercher').fill(client.cin);
    await expect(page.locator('tbody tr')).toHaveCount(1);
  });

  test('l’admin ajoute une demande avec un nouveau client', async ({ page }) => {
    await page.goto('/admin/demandes');
    await page.getByRole('button', { name: '+ Ajouter une demande' }).click();
    await page.getByRole('button', { name: 'Nouveau client' }).click();
    await page.locator('#a-nom').fill(autre.nom);
    await page.locator('#a-prenom').fill(autre.prenom);
    await page.locator('#a-cin').fill(autre.cin);
    await page.locator('#a-naissance').fill(autre.naissance);
    await page.locator('#a-tel').fill(autre.telephone);
    await page.locator('#a-email').fill(autre.email);
    await page.locator('#a-mdp').fill(autre.mdp);
    await page.locator('#d-montant').fill('60000');
    await page.locator('#d-duree').fill('36');
    await page.locator('#d-revenus').fill('18000');
    await page.locator('#d-charges').fill('0');
    await page.getByRole('button', { name: /Créer|Ajouter la demande|Enregistrer/ }).last().click();

    await expect(page.getByRole('status')).toBeVisible();
    await page.getByLabel('Rechercher').fill(autre.cin);
    await expect(page.locator('tbody tr')).toHaveCount(1);
  });

  test('l’admin modifie un paramètre du scoring', async ({ page }) => {
    await page.goto('/admin/parametres');
    await expect(page.locator('input').first()).toBeVisible();
    const champ = page.locator('input').first();
    const valeur = await champ.inputValue();
    await champ.fill(valeur);
    await page.getByRole('button', { name: /Enregistrer/ }).first().click();
    await expect(page.getByRole('status')).toBeVisible();
  });

  test('l’admin supprime la demande puis le client', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    await page.goto('/admin/demandes');
    await page.getByLabel('Rechercher').fill(client.cin);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByRole('button', { name: 'Supprimer' }).first().click();
    await expect(page.locator('tbody')).toContainText('Aucune demande');

    await page.goto('/admin/utilisateurs');
    await page.getByLabel('Rechercher').fill(client.cin);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByRole('button', { name: 'Supprimer' }).first().click();
    await expect(page.locator('tbody')).toContainText('Aucun client');
  });
});
