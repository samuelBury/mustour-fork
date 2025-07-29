# 1. Base légère
FROM node:20-slim

# 2. Installer les dépendances système nécessaires
RUN apt-get update && apt-get install -y openssl

# 3. Dossier de travail
WORKDIR /app

# 4. Copier uniquement les fichiers nécessaires
COPY package.json package-lock.json* yarn.lock* ./

# 5. Installer les dépendances (ignorer les peer deps)
RUN npm install --legacy-peer-deps

# 6. Copier le reste du code
COPY . .

# 7. Construire l'app Next.js
RUN npm run build

# 8. Lancer le serveur en production
CMD ["npm", "start"]
