# CreditSim - Frontend

Interface web du simulateur de prêt **CreditSim** (PFA EMSI, encadrant : M. Said Wahid).
Angular · Bootstrap · Nginx · Docker · GitHub Actions.

Le backend (API Spring Boot, base PostgreSQL) est dans un autre dépôt : `creditsim-backend`.

## Les 10 interfaces

| Espace | Page | Adresse |
|---|---|---|
| Public | Accueil | `/` |
| Public | Simulateur de prêt (mensualité en temps réel) | `/simulateur` |
| Public | Connexion / Inscription | `/login`, `/inscription` |
| Client | Tableau de bord (liste des demandes et statuts) | `/client/demandes` |
| Client | Formulaire de demande de crédit | `/client/demandes/nouvelle` |
| Client | Résultat : score, décision préliminaire, taux | `/client/demandes/:id` |
| Gestionnaire | Tableau de bord (code couleur vert / orange / rouge) | `/gestionnaire/demandes` |
| Gestionnaire | Détail du dossier : valider, rejeter avec motif, commentaire, export PDF | `/gestionnaire/demandes/:id` |
| Administrateur | Gestion des utilisateurs | `/admin/utilisateurs` |
| Administrateur | Paramétrage du scoring | `/admin/parametres` |

Les routes sont protégées par rôle (`roleGuard`) : un client qui ouvre `/admin/...` est renvoyé vers son espace.

## Lancer en développement

Démarrer d'abord le backend (voir son README : `docker compose up -d db` puis `./mvnw spring-boot:run`), puis :

```bash
npm install
npm start            # http://localhost:4200 ; les appels /api sont relayés vers http://localhost:8080
```

## Tests et compilation

```bash
npm test -- --no-watch    # tests unitaires (Vitest)
npm run build             # compilation de production dans dist/
```

## Architecture

```
src/app
├── core/       AuthService (JWT), authInterceptor (en-tête Bearer, déconnexion sur 401),
│               roleGuard, ApiService (tous les appels REST), models, erreurs
├── pages/      une page = un composant (home, simulateur, login, inscription, client-*, gestionnaire-*, admin-*)
├── app.routes.ts   routes avec chargement à la demande et gardes
└── app.config.ts   HttpClient + intercepteur, langue française
```

Le jeton JWT est conservé dans le navigateur (localStorage) jusqu'à son expiration et ajouté à chaque appel `/api`.

## Docker

Le `Dockerfile` compile l'application avec Node, puis la sert avec Nginx. Nginx relaie `/api/` vers le backend
(variable `BACKEND_URL`, par défaut `http://backend:8080`) : le navigateur ne voit qu'une seule adresse, donc pas de CORS. Le délai de réponse est porté à 5 minutes, car l'analyse IA d'une demande (Ollama) peut être longue.

Pour lancer toute l'application (base + backend + ce frontend), utiliser le `docker-compose.yml` du dépôt backend :
il télécharge l'image `ghcr.io/<compte>/creditsim-frontend` publiée par ce dépôt.

## CI/CD (GitHub Actions)

Fichier `.github/workflows/ci.yml` :

1. **build-test** : `npm ci`, tests unitaires, compilation de production.
2. **docker** : construit l'image, démarre le conteneur et vérifie que le site répond (accueil et route Angular `/login`).
3. **CD** : sur `main` ou un tag `v*`, publie `ghcr.io/<compte>/creditsim-frontend` (tags `latest` et SHA court).
