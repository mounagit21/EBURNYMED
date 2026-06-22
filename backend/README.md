# Eburny Med Backend

## Configuration

Créer un fichier `.env`:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=eburny_med
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=eburny_med_secret_key_2024
```

## Setup

1. Installer PostgreSQL et créer la base:
   ```bash
   createdb eburny_med
   ```

2. Initialiser les tables:
   ```bash
   npm run db:init
   ```

3. Démarrer le serveur:
   ```bash
   npm run dev
   ```

## API Endpoints

- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/profile` - Profil utilisateur
- `PUT /api/profile` - Mettre à jour le profil
- `PUT /api/health-record` - Mettre à jour le carnet de santé
- `GET /api/doctors` - Liste des médecins
- `GET /api/doctors/:id` - Détails médecin
- `GET /api/doctors/:id/slots` - Créneaux disponibles
- `GET /api/appointments` - Rendez-vous utilisateur
- `POST /api/appointments` - Créer un RDV
- `PUT /api/appointments/:id/status` - Mettre à jour le statut
- `GET /api/conversations` - Conversations
- `GET /api/messages` - Messages d'une conversation
- `POST /api/messages` - Envoyer un message