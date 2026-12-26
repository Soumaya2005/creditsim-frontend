import { expect, test } from '@playwright/test';
import { connecter, deconnecter, deposerDemande, GESTIONNAIRE, inscrire, unClientUnique } from './outils';

test.describe('Parcours gestionnaire', () => {
  const client = unClientUnique('Gest');

  test('un client dépose une demande à traiter', async ({ page }) => {
    await inscrire(page, client);
    await deposerDemande(page);
    await expect(page.getByText('En étude').first()).toBeVisible();
  });

  test('le gestionnaire retrouve le dossier, exige un motif pour rejeter, puis valide', async ({ page }) => {
    await connecter(page, GESTIONNAIRE.email, GESTIONNAIRE.mdp);
    await page.getByRole('link', { name: 'Dossiers' }).click();
    await expect(page.getByRole('heading', { name: 'Dossiers de crédit' })).toBeVisible();

    await page.getByLabel('Rechercher').fill(client.cin);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByRole('link', { name: 'Ouvrir' }).click();
    await expect(page).toHaveURL(/\/gestionnaire\/demandes\/\d+$/);

    // Rejet sans motif : refusé côté interface
    await page.getByRole('button', { name: 'Rejeter' }).click();
    await expect(page.getByRole('alert')).toContainText('motif');

    // Note interne enregistrée sans changer le statut
    await page.locator('#commentaire').fill('Dossier vérifié par téléphone');
    await page.getByRole('button', { name: /Enregistrer/ }).click();
    await expect(page.getByRole('status')).toContainText('Commentaire enregistré');

    // Validation avec un motif
    await page.locator('#motif').fill('Dossier complet et revenus suffisants');
    await page.getByRole('button', { name: 'Valider' }).click();
    await expect(page.getByRole('status')).toContainText('Dossier validé');
  });

  test('le gestionnaire exporte la fiche PDF du dossier', async ({ page }) => {
    await connecter(page, GESTIONNAIRE.email, GESTIONNAIRE.mdp);
    await page.goto('/gestionnaire/demandes');
    await page.getByLabel('Rechercher').fill(client.cin);
    await page.getByRole('link', { name: 'Ouvrir' }).click();
    const telechargement = page.waitForEvent('download');
    await page.getByRole('button', { name: /Exporter en PDF/ }).click();
    expect((await telechargement).suggestedFilename().toLowerCase()).toContain('.pdf');
  });

  test('le filtre par statut « Acceptée » affiche le dossier validé', async ({ page }) => {
    await connecter(page, GESTIONNAIRE.email, GESTIONNAIRE.mdp);
    await page.goto('/gestionnaire/demandes');
    await page.getByLabel('Rechercher').fill(client.cin);
    await page.getByLabel('Filtrer par statut').selectOption('ACCEPTEE');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByLabel('Filtrer par statut').selectOption('REFUSEE');
    await expect(page.locator('tbody tr')).toHaveCount(0);
  });

  test('le client voit la décision sur sa demande', async ({ page }) => {
    await connecter(page, client.email, client.mdp);
    await page.getByRole('link', { name: 'Mes demandes' }).click();
    await expect(page.locator('tbody')).toContainText('Acceptée');
    await deconnecter(page);
  });

  test('le client reçoit la décision du gestionnaire avec le motif dans sa cloche', async ({ page }) => {
    await connecter(page, client.email, client.mdp);
    await page.locator('#bouton-notifications').click();
    const panneau = page.locator('#panneau-notifications');
    await expect(panneau).toContainText('Le gestionnaire a validé votre demande');
    await expect(panneau).toContainText('Dossier complet et revenus suffisants');
    await panneau.locator('.notif-ligne', { hasText: 'gestionnaire a validé' }).click();
    await expect(page).toHaveURL(/\/client\/demandes\/\d+$/);
    await deconnecter(page);
  });
});
