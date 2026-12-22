/** Enregistre un fichier reçu de l'API (PDF, etc.) sur l'ordinateur de l'utilisateur. */
export function enregistrerFichier(blob: Blob, nom: string): void {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nom;
  lien.click();
  URL.revokeObjectURL(url);
}
