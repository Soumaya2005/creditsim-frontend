# CreditSim — Frontend (Angular)

Interface web du simulateur de prêt **CreditSim** — Projet de Fin d'Année (PFA) EMSI, encadrant : M. Said Wahid.

**Angular** · **Bootstrap 5** · **Nginx** · **Docker** · **Azure** · **DevSecOps**

Le backend (API Spring Boot, base PostgreSQL) est dans un autre dépôt : [`creditsim-backend`](https://github.com/Soumaya2005/creditsim-backend).

---

## 🚀 Lancer en développement

Démarrer d'abord le backend (voir son README : `docker compose up -d db` puis `./mvnw spring-boot:run`), puis :

```bash
npm install
npm start            # http://localhost:4200 ; les appels /api sont relayés vers http://localhost:8080
```
## 🧪 Tests et compilation
```
npm test -- --no-watch    # tests unitaires (Vitest)
npm run build             # compilation de production dans dist/
```

## 📄 Les interfaces

| Espace | Page | Adresse |
| :--- | :--- | :--- |
| Public | Accueil | `/` |
| Public | Connexion / Inscription | `/login`, `/inscription` |
| Client | Tableau de bord (liste des demandes et statuts) | `/client/demandes` |
| Client | Formulaire de demande de crédit | `/client/demandes/nouvelle` |
| Client | Résultat : score, décision préliminaire, taux | `/client/demandes/:id` |
| Client | Profil (modification des informations) | `/client/profil` |
| Client | Assistant IA (chatbot) | `/assistant` |
| Gestionnaire | Tableau de bord (code couleur vert / orange / rouge) | `/gestionnaire/demandes` |
| Gestionnaire | Détail du dossier : valider, rejeter, commenter, export PDF | `/gestionnaire/demandes/:id` |
| Administrateur | Gestion des utilisateurs (ajout, suppression, modification) | `/admin/utilisateurs` |
| Administrateur | Gestion des demandes (liste, suppression) | `/admin/demandes` |
| Administrateur | Paramétrage du scoring | `/admin/parametres` |

Les routes sont protégées par rôle (roleGuard) : un client qui ouvre /admin/... est renvoyé vers son espace.

## 🏗️ Architecture

```text

src/app
├── core/       AuthService (JWT), authInterceptor (en-tête Bearer, déconnexion sur 401),
│               roleGuard, ApiService (tous les appels REST), notifications.service.ts,
│               telechargement.ts, models, erreurs
├── pages/      une page = un composant (home, login, inscription, assistant, client-*,
│               gestionnaire-*, admin-*)
├── app.routes.ts   routes avec chargement à la demande et gardes
└── app.config.ts   HttpClient + intercepteur, langue française
```

Le jeton JWT est conservé dans le navigateur (localStorage) jusqu'à son expiration et ajouté à chaque appel /api.

## 🎨 Design

- **Bootstrap 5** pour la mise en page responsive.
- **Poppins** comme police principale.
- Palette : bleu marine (`#0b3d91`) et bleu clair (`#e8eef9`).
- Cartes avec ombres douces, boutons arrondis, badges colorés pour les statuts.

## 🐳 Docker

Le `Dockerfile` compile l'application avec Node 22, puis la sert avec Nginx.

Nginx relaie `/api/` vers le backend (variable `BACKEND_URL`, par défaut `http://backend:8080`) : le navigateur ne voit qu'une seule adresse, donc **pas de CORS**.

Le délai de réponse est porté à 5 minutes, car l'analyse IA d'une demande (Ollama) peut être longue.

Pour lancer toute l'application (base + backend + ce frontend), utiliser le `docker-compose.yml` du dépôt backend : il télécharge l'image `ghcr.io/<compte>/creditsim-frontend` publiée par ce dépôt.
## 🔄 CI/CD (GitHub Actions)

Fichier `.github/workflows/ci.yml` :

- **build-test** : `npm ci`, tests unitaires, compilation de production.
- **docker** : construit l'image, démarre le conteneur et vérifie que le site répond (accueil et route Angular `/login`).
- **trivy** : scanne l'image Docker avec Trivy (SARIF).
- **CD** : sur `main` ou un tag `v*`, publie `ghcr.io/<compte>/creditsim-frontend` (tags `latest` et SHA court).

## 🛡️ DevSecOps

- **Dependabot** : `.github/dependabot.yml` surveille les dépendances npm.
- **CodeQL** : `.github/workflows/codeql.yml` analyse le code TypeScript à chaque push.
- **Trivy** : scan des images Docker dans le job `trivy` du CI.
- **GitHub Secrets** : `DB_PASSWORD` et `JWT_SECRET` sont stockés dans Settings → Secrets → Actions.

## ☁️ Déploiement Azure

L'application est déployée sur une VM Ubuntu (Azure for Students) :

- **URL** : `http://9.205.157.66`
- **Backend** : `http://9.205.157.66/api`
- **Swagger** : `http://9.205.157.66/swagger-ui.html`
- **SSH** : port 22 restreint à l'IP de l'étudiant (`105.154.2.77/32`) dans le NSG `vm-creditsimNSG`
- **Conteneurs** : `db`, `backend`, `frontend`, `ollama` (profil `ia`)

## Commandes utiles :

```bash
# Se connecter à la VM depuis Azure Cloud Shell
ssh -i ~/vmkey azureuser@9.205.157.66

# Voir l'état des conteneurs
cd ~/creditsim
docker compose -f docker-compose.azure.yml ps

# Arrêter la VM (économie de crédit)
az vm deallocate -g rg-creditsim-new -n vm-creditsim
# Redémarrer la VM
az vm start -g rg-creditsim-new -n vm-creditsim
```

## 📌 Notes pour le développement

- Le proxy de développement (`proxy.conf.json`) redirige `/api` vers `http://localhost:8080`.
- Les tests unitaires utilisent **Vitest** (configuré dans `angular.json`).
- Le build de production se trouve dans `dist/creditsim-frontend`.
- Les fichiers `.github/dependabot.yml`, `.github/workflows/ci.yml` et `.github/workflows/codeql.yml` sont présents dans le dépôt.
