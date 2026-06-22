# Eburny Med - Application Médicale Full Stack

## Structure du Projet

```
EburnyMedApp/
├── web/          → Application Web (React + Vite)
├── mobile/       → Application Mobile (React Native + Expo)
└── backend/      → API Backend (Node.js + Express + PostgreSQL)
```

---

## Installation Rapide

### 1. Backend (Node.js + PostgreSQL)

```bash
cd backend

# Créer la base de données PostgreSQL
createdb eburny_med

# Créer le fichier .env
echo "PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=eburny_med
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=eburny_med_secret_key_2024" > .env

# Installer et démarrer
npm install
npm run dev
```

### 2. Mobile (React Native + Expo)

```bash
cd mobile
npm install
npx expo start
```

### 3. Web (React + Vite)

```bash
cd ../EBURNY MED  # Dossier original
npm install
npm run dev
```

---

## Comptes Demo

- **Patient:** patient@demo.com / demo1234
- **Médecin:** medecin@demo.com / demo1234
- **Admin:** admin@demo.com / demo1234

---

## Fonctionnalités

| Feature | Web | Mobile | Backend |
|---------|-----|--------|---------|
| Authentification | ✅ | ✅ | ✅ |
| Photos de profil | ✅ | ✅ | ✅ |
| Carnet de santé (patient) | ✅ | ✅ | ✅ |
| Carnet visible (médecin) | ✅ | ✅ | ✅ |
| Recherche médecins | ✅ | ✅ | ✅ |
| Prise de RDV | ✅ | ✅ | ✅ |
| Créneaux grisés | ✅ | ✅ | ✅ |
| Motif de consultation | ✅ | ✅ | ✅ |
| Messages | ✅ | ✅ | ✅ |
| Dashboard patient/médecin | ✅ | ✅ | ✅ |

---

## API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/profile
PUT    /api/profile
PUT    /api/health-record
GET    /api/doctors
GET    /api/doctors/:id
GET    /api/doctors/:id/slots
GET    /api/appointments
POST   /api/appointments
PUT    /api/appointments/:id/status
GET    /api/conversations
GET    /api/messages
POST   /api/messages
GET    /api/patients/:id/health
```

---

## Technologies

- **Frontend Web:** React, Vite, TypeScript, Tailwind, shadcn/ui
- **Frontend Mobile:** React Native, Expo, React Navigation
- **Backend:** Node.js, Express, TypeScript, PostgreSQL, JWT, bcrypt