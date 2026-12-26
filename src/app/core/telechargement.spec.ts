import { enregistrerFichier } from './telechargement';

describe('enregistrerFichier', () => {
  let creer: ReturnType<typeof vi.fn>;
  let revoquer: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    creer = vi.fn(() => 'blob:creditsim-test');
    revoquer = vi.fn();
    // jsdom ne fournit pas ces deux fonctions du navigateur.
    URL.createObjectURL = creer as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revoquer as unknown as typeof URL.revokeObjectURL;
  });

  afterEach(() => vi.restoreAllMocks());

  it('déclenche le téléchargement du fichier sous le nom demandé', () => {
    const noms: string[] = [];
    const adresses: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      noms.push(this.download);
      adresses.push(this.href);
    });
    const fichier = new Blob(['%PDF'], { type: 'application/pdf' });

    enregistrerFichier(fichier, 'demande-12.pdf');

    expect(creer).toHaveBeenCalledWith(fichier);
    expect(noms).toEqual(['demande-12.pdf']);
    expect(adresses[0]).toContain('blob:creditsim-test');
  });

  it("libère l'adresse temporaire une fois le téléchargement lancé", () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    enregistrerFichier(new Blob(['x']), 'dossier-1.pdf');

    expect(revoquer).toHaveBeenCalledWith('blob:creditsim-test');
  });
});
