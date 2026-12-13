# Frontend CreditSim (Angular) : compilation avec Node, puis service des fichiers par Nginx

# ---- Étape 1 : compilation de l'application Angular ----
FROM node:22-alpine AS build
WORKDIR /app

# Les dépendances d'abord : cette couche est mise en cache tant que package*.json ne change pas
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---- Étape 2 : image d'exécution légère (Nginx) ----
FROM nginx:1.27-alpine

# Adresse du backend (nom du service dans docker-compose.yml), modifiable au lancement
ENV BACKEND_URL=http://backend:8080

# Demande à l'image Nginx de lire les serveurs DNS du conteneur (variable NGINX_LOCAL_RESOLVERS, utilisée par nginx.conf)
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

# Le modèle est transformé en configuration (envsubst) au démarrage de l'image
COPY nginx.conf /etc/nginx/templates/default.conf.template

COPY --from=build /app/dist/creditsim-frontend/browser /usr/share/nginx/html

EXPOSE 80
