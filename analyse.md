# Analyse Complète du Projet EBURNY MED

## Table des Matières
1. [Présentation du Projet](#1-présentation-du-projet)
2. [Architecture du Projet](#2-architecture-du-projet)
3. [Structure des Dossiers](#3-structure-des-dossiers)
4. [Schéma de la Base de Données (Prisma)](#4-schéma-de-la-base-de-données-prisma)
5. [Fonctionnalités - Patient](#5-fonctionnalités---patient)
6. [Fonctionnalités - Médecin](#6-fonctionnalités---médecin)
7. [Fonctionnalités Système](#7-fonctionnalités-système)
8. [Dépendances et Technologies](#8-dépendances-et-technologies)
9. [API Endpoints](#9-api-endpoints)
10. [Services Implémentés](#10-services-implémentés)

---

## 1. Présentation du Projet

**EBURNY MED** est une application mobile et backend de gestion de rendez-vous médicaux permettant aux patients de prendre rendez-vous avec des médecins, de communiquer via chat, et aux médecins de gérer leur agenda.

### Stack Technique
- **Mobile** : React Native (Expo SDK 54), TypeScript
- **Backend** : Node.js, Express, TypeScript
- **Base de données** : PostgreSQL
- **ORM** : Prisma
- **Authentification** : JWT

---

## 2. Architecture du Projet

```
EburnyMedApp/
├── backend/                    # API Node.js/Express
│   ├── src/
│   │   ├── controllers/       # Logique métier
│   │   ├── middleware/         # Authentification JWT
│   │   ├── routes/            # Définition des routes API
│   │   ├── services/          # Services (email, notifications, cron)
│   │   ├── types/            # Types TypeScript
│   │   ├── config/            # Configuration Prisma
│   │   └── index.ts           # Point d'entrée serveur
│   ├── prisma/
│   │   └── schema.prisma      # Schéma de la base de données
│   └── uploads/               # Fichiers uploadés
│
├── mobile/                    # Application React Native/Expo
│   ├── src/
│   │   ├── screens/           # Écrans de l'application
│   │   ├── navigation/        # Navigation (Stack + Tabs)
│   │   ├── contexts/          # Contextes React (Auth)
│   │   ├── services/           # Services API et notifications
│   │   ├── components/        # Composants réutilisables
│   │   └── constants/          # Constantes (icônes)
│   └── android/               # Projet natif Android
│
└── web/                       # Application web (future)
```

---

## 3. Structure des Dossiers

### Backend (`backend/`)

| Dossier/Fichier | Description |
|-----------------|-------------|
| `src/index.ts` | Point d'entrée du serveur Express. Configure CORS, multer, routes et démarre le cron job |
| `src/controllers/` | Contrôleurs contenant la logique métier de chaque fonctionnalité |
| `src/routes/routes.ts` | Définition de toutes les routes API avec middleware d'authentification |
| `src/middleware/auth.ts` | Middleware JWT pour protéger les routes privées |
| `src/services/emailService.ts` | Service d'envoi d'emails (OTP, support) via Nodemailer |
| `src/services/notificationService.ts` | Service de notifications push via Expo Push API |
| `src/services/cronService.ts` | Tâches planifiées (rappels de RDV) |
| `src/config/prisma.ts` | Configuration et instance singleton du client Prisma |
| `prisma/schema.prisma` | Schéma complet de la base de données |
| `uploads/` | Dossier de stockage des fichiers uploadés (photos, documents) |

### Mobile (`mobile/`)

| Dossier/Fichier | Description |
|-----------------|-------------|
| `App.tsx` | Composant racine avec AuthProvider |
| `src/screens/` | 22 écrans (connexion, dashboard, chat, profil, etc.) |
| `src/navigation/AppNavigator.tsx` | Configuration de la navigation Stack + Tab |
| `src/contexts/AuthContext.tsx` | Gestion globale de l'authentification et utilisateur |
| `src/services/api.ts` | Service API Axios avec interceptors |
| `src/services/notificationService.ts` | Configuration expo-notifications |
| `src/components/` | Composants réutilisables (BootSplash) |

---

## 4. Schéma de la Base de Données (Prisma)

### Modèle User
```prisma
model User {
  id          Int       @id @default(autoincrement())
  email       String    @unique
  password    String
  name        String
  role        String    @default("patient")  // "patient" ou "medecin"
  phone       String?
  photoUrl    String?
  speciality  String?   // Spécialité médicale (pour les médecins)
  verified    Boolean   @default(false)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  // Localisation patient
  city        String?
  commune    String?
  quartier   String?

  // Localisation médecin
  hospitalName String?
  address     String?
  doctorCity  String?

  // Push notification token
  pushToken String?

  // Password reset OTP
  resetCode String?
  resetCodeExpires DateTime?

  // Relations
  healthRecords         HealthRecord[]
  patientAppointments   Appointment[] @relation("PatientAppointments")
  doctorAppointments    Appointment[] @relation("DoctorAppointments")
  sentMessages          Message[] @relation("SentMessages")
  receivedMessages      Message[] @relation("ReceivedMessages")
  prescriptions         Prescription[] @relation("PatientPrescriptions")
  doctorPrescriptions    Prescription[] @relation("DoctorPrescriptions")
  doctorProfile         DoctorProfile?
  doctorAvailability    DoctorAvailability[]
}
```

### Modèle HealthRecord
```prisma
model HealthRecord {
  id            Int      @id @default(autoincrement())
  userId        Int
  weight        String?
  bloodPressure String?
  bloodSugar    String?
  recordedAt    DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```
*Stocke les données de santé des patients (poids, tension, glycémie).*

### Modèle DoctorProfile
```prisma
model DoctorProfile {
  id          Int      @id @default(autoincrement())
  userId      Int      @unique
  experience  String?
  location    String?
  price       String?
  about       String?
  education   String?
  rating      Float    @default(0)
  reviewsCount Int     @default(0)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```
*Profil étendu des médecins (expérience, tarifs, notation).*

### Modèle Appointment
```prisma
model Appointment {
  id          Int       @id @default(autoincrement())
  patientId   Int
  doctorId    Int
  date        DateTime
  time        String
  duration    Int       @default(30)
  status      String    @default("en_attente")
             //Statuses: "en_attente", "confirme", "termine", "annule"
  reason      String?
  location    String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  reminderSent Boolean   @default(false)

  patient     User      @relation("PatientAppointments")
  doctor      User      @relation("DoctorAppointments")
  prescriptions Prescription[]
}
```
*Gère les rendez-vous entre patients et médecins.*

### Modèle Conversation
```prisma
model Conversation {
  id            Int       @id @default(autoincrement())
  participant1Id Int
  participant2Id Int
  createdAt     DateTime  @default(now())

  messages Message[]
}
```
*Regroupe les messages entre deux utilisateurs.*

### Modèle Message
```prisma
model Message {
  id             Int       @id @default(autoincrement())
  conversationId Int
  senderId       Int
  receiverId     Int
  text           String
  type           String?   @default("text")
              //Types: "text", "image", "video", "document", "voice", "contact"
  mediaUrl       String?
  fileName       String?
  fileType       String?
  read           Boolean   @default(false)
  createdAt      DateTime  @default(now())

  conversation Conversation @relation
  sender       User        @relation("SentMessages")
  receiver     User        @relation("ReceivedMessages")
}
```
*Messages individuels dans une conversation.*

### Modèle Prescription
```prisma
model Prescription {
  id           Int       @id @default(autoincrement())
  patientId    Int
  doctorId     Int
  appointmentId Int?
  content      String
  createdAt    DateTime  @default(now())

  patient     User        @relation("PatientPrescriptions")
  doctor      User        @relation("DoctorPrescriptions")
  appointment Appointment?
}
```
*Ordonnances médicales émises par les médecins.*

### Modèle DoctorAvailability
```prisma
model DoctorAvailability {
  id          Int      @id @default(autoincrement())
  userId      Int
  day         Int      // 0=Dimanche, 1=Lundi, ..., 6=Samedi
  startTime   String   @default("09:00")
  endTime     String   @default("17:00")
  pauseStart  String?  // Début pause déjeuner
  pauseEnd    String?  // Fin pause déjeuner
  isAvailable Boolean  @default(true)
  price      Int      @default(5000) // Prix en FCFA

  @@unique([userId, day])
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```
*Disponibilités hebdomadaires des médecins.*

---

## 5. Fonctionnalités - Patient

### 5.1 Authentification
- Inscription (email, mot de passe, nom, localisation)
- Connexion avec email/mot de passe
- Déconnexion
- **Nouveau** : Réinitialisation mot de passe via OTP email

### 5.2 Recherche de Médecins
- Liste des médecins disponibles
- Filtrage par spécialité
- Recherche par nom
- Consultation du profil médecin (photo, spécialité, expérience, prix, horaires)

### 5.3 Prise de Rendez-vous
- Consultation des créneaux disponibles par date
- Prise de rendez-vous avec sélection du créneau
- Annulation de rendez-vous
- Visualisation de l'historique des rendez-vous
- **Nouveau** : Rappel push 2h avant le RDV

### 5.4 Santé
- Enregistrement des données de santé (poids, tension, glycémie)
- Consultation de l'historique des données de santé

### 5.5 Localisation
- Définition de la ville, commune et quartier

### 5.6 Chat / Messagerie
- Liste des conversations
- Envoi et réception de messages
- Support images, vidéos, documents, voix
- **Nouveau** : Notification push si destinataire inactif

### 5.7 Paiements
- Historique des paiements (rendez-vous terminés)

### 5.8 Profil
- Modification des informations personnelles
- Upload de photo de profil
- **Nouveau** : Accès au support et réinitialisation mot de passe

### 5.9 Support
- **Nouveau** : Formulaire de contact pour signaler un problème

---

## 6. Fonctionnalités - Médecin

### 6.1 Authentification
- Inscription (email, mot de passe, nom, spécialité, localisation hopital)
- Connexion
- Déconnexion

### 6.2 Dashboard
- Vue d'ensemble des rendez-vous du jour
- Prochains rendez-vous

### 6.3 Agenda
- Liste des rendez-vous avec filtres (date, statut)
- Visualisation du planning journalier
- Confirmation/Annulation de rendez-vous
- Marquer comme terminé
- Accès au dossier santé du patient

### 6.4 Disponibilités
- Configuration des horaires de travail par jour
- Définition des heures de pause
- Activation/désactivation des jours
-设定 des tarifs de consultation

### 6.5 Localisation
- Définition du nom de l'hopital
- Adresse complète
- Ville

### 6.6 Chat / Messagerie
- Même système que les patients
- Communication avec les patients

### 6.7 Profil
- Modification des informations
- Upload de photo
- Consultation du profil public

### 6.8 Support
- **Nouveau** : Formulaire de contact pour signaler un problème

---

## 7. Fonctionnalités Système

### 7.1 Notifications Push
- **Enregistrement du token** : À chaque connexion, le token Expo Push est stocké en base
- **Rappels automatiques** : Cron job toutes les 15 minutes vérifie les RDV dans 2h et envoie une notification
- **Notifications de chat** : Quand un message est envoyé à un utilisateur inactif, une notification push est envoyée

### 7.2 Sécurité OTP
- Génération d'un code à 6 chiffres
- Expiration du code après 10 minutes
- Envoi par email via Gmail SMTP
- Vérification du code avant mise à jour du mot de passe
- Hachage bcrypt pour le stockage du mot de passe

### 7.3 Système de Support Invisible
- L'utilisateur ne voit jamais l'adresse de destination
- Email envoyé automatiquement à `vickymouna19@gmail.com`
- Objet du mail : "Nouveau Ticket Support - [Nom de l'utilisateur]"

### 7.4 Cron Jobs
- Exécution toutes les 15 minutes
- Logique :
  1. Chercher les RDV CONFIRMED sans rappel envoyé
  2. Vérifier si le RDV est dans exactement 2 heures
  3. Envoyer notification push au patient et au médecin
  4. Marquer `reminderSent = true`

---

## 8. Dépendances et Technologies

### Backend

| Dépendance | Version | Raison d'installation |
|------------|---------|------------------------|
| `express` | ^5.2.1 | Framework serveur HTTP |
| `@prisma/client` | 5.22.0 | ORM pour PostgreSQL |
| `prisma` | 5.22.0 | CLI Prisma (migration, generation) |
| `jsonwebtoken` | ^9.0.3 | Authentification JWT |
| `bcryptjs` | ^3.0.3 | Hachage des mots de passe |
| `multer` | ^2.1.1 | Gestion des uploads de fichiers |
| `cors` | ^2.8.6 | Autoriser les requêtes cross-origin |
| `dotenv` | ^17.4.1 | Variables d'environnement |
| `nodemailer` | (latest) | Envoi d'emails (OTP, support) |
| `node-cron` | (latest) | Tâches planifiées (rappels) |

**Dépendances de développement :**
- `typescript`, `ts-node`, `nodemon` : Développement TypeScript
- `@types/*` : Types TypeScript

### Mobile

| Dépendance | Version | Raison d'installation |
|------------|---------|------------------------|
| `expo` | ~54.0.33 | Framework React Native |
| `react-native` | 0.81.5 | Bibliothèque UI mobile |
| `@react-navigation/native` | ^7.2.2 | Navigation |
| `@react-navigation/stack` | ^7.6.13 | Navigation par pile |
| `@react-navigation/bottom-tabs` | ^7.15.9 | Navigation par onglets |
| `expo-secure-store` | ~15.0.8 | Stockage sécurisé (token JWT) |
| `expo-notifications` | ~0.32.16 | Notifications push |
| `expo-device` | (latest) | Informations sur l'appareil |
| `expo-image-picker` | ~17.0.10 | Sélection d'images |
| `expo-file-system` | ~19.0.21 | Accès au système de fichiers |
| `expo-location` | ~19.0.8 | Géolocalisation |
| `expo-av` | ^16.0.8 | Audio/Vidéo |
| `expo-sharing` | ~14.0.8 | Partage de fichiers |
| `expo-document-picker` | ~14.0.8 | Sélection de documents |
| `axios` | ^1.15.0 | Client HTTP pour API |
| `@expo/vector-icons` | ^15.0.3 | Icônes (Ionicons) |
| `@react-native-async-storage/async-storage` | 2.2.0 | Stockage local |
| `expo-linear-gradient` | ~15.0.8 | Dégradés visuels |

---

## 9. API Endpoints

### Authentification
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| POST | `/api/auth/register` | Inscription | Non |
| POST | `/api/auth/login` | Connexion | Non |
| POST | `/api/auth/request-reset` | Demande OTP | Non |
| POST | `/api/auth/verify-reset` | Vérification OTP | Non |
| POST | `/api/auth/update-password` | Nouveau mot de passe | Non |

### Profil
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/profile` | Obtenir profil | Oui |
| PUT | `/api/profile` | Modifier profil | Oui |
| PUT | `/api/health-record` | Mettre à jour santé | Oui |
| PUT | `/api/push-token` | Enregistrer token push | Oui |

### Médecins
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/doctors` | Liste médecins | Oui |
| GET | `/api/doctors/:id` | Détail médecin | Oui |
| GET | `/api/doctors/:id/slots` | Créneaux disponibles | Oui |

### Rendez-vous
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/appointments` | Liste RDV | Oui |
| GET | `/api/appointments/next` | Prochain RDV | Oui |
| POST | `/api/appointments` | Créer RDV | Oui |
| PUT | `/api/appointments/:id/status` | Modifier statut | Oui |

### Messages
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/conversations` | Liste conversations | Oui |
| GET | `/api/messages` | Messages conversation | Oui |
| POST | `/api/messages` | Envoyer message | Oui |

### Disponibilités
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/availability` | Obtenir disponibilités | Oui |
| POST | `/api/availability` | Sauvegarder disponibilités | Oui |

### Localisation
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| PUT | `/api/patient-location` | Localisation patient | Oui |
| PUT | `/api/doctor-location` | Localisation médecin | Oui |
| GET | `/api/doctor-location` | Obtenir localisation | Oui |

### Autres
| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| GET | `/api/patients/:id/health` | Dossier santé patient | Oui (medecin) |
| GET | `/api/payments` | Historique paiements | Oui |
| POST | `/api/upload` | Upload fichier | Non |
| POST | `/api/support` | Envoyer ticket support | Oui |

---

## 10. Services Implémentés

### 10.1 Email Service (`emailService.ts`)
```typescript
// Fonctions exportées :
sendEmail(to, subject, html)      // Envoi email générique
sendOTPEmail(to, code)           // Envoi code OTP
sendSupportEmail(userName, email, message) // Envoi ticket support
```
*Utilise Nodemailer avec Gmail SMTP*

### 10.2 Notification Service (`notificationService.ts`)
```typescript
// Backend :
sendPushNotification(notification)         // Envoi via Expo Push API
sendAppointmentReminder(appointmentId)     // Rappel RDV
sendChatNotification(receiverId, sender, text) // Notification message

// Mobile :
registerForPushNotificationsAsync()         // Obtient le token Expo
setupNotificationListeners()              // Écoute des notifications
scheduleLocalNotification()               // Notification locale
```

### 10.3 Cron Service (`cronService.ts`)
```typescript
startAppointmentReminderCron()
// Exécution : */15 * * * * (toutes les 15 minutes)
// Logique : Cherche RDV dans 2h, envoie notification
```

---

## Résumé des Nouvelles Fonctionnalités (Dernière Implémentation)

### Notifications & Rappels
- ✅ Enregistrement du token push à la connexion
- ✅ Cron job pour rappels automatiques (2h avant RDV)
- ✅ Notifications de chat pour messages non lus

### Sécurité OTP
- ✅ Route `/auth/request-reset` - Génère et envoie OTP
- ✅ Route `/auth/verify-reset` - Vérifie le code
- ✅ Route `/auth/update-password` - Met à jour le mot de passe
- ✅ Écrans mobiles : Email → OTP → Nouveau mot de passe

### Support Client
- ✅ Route `/support` - Envoie email à vickymouna19@gmail.com
- ✅ Écran "Aide & Support" accessible depuis le profil
- ✅ Masquage de l'adresse de destination pour l'utilisateur

### Modifications Base de Données
- ✅ `User.pushToken` - Stockage du token push
- ✅ `User.resetCode` - Code OTP
- ✅ `User.resetCodeExpires` - Expiration OTP
- ✅ `Appointment.reminderSent` - Éviter doubles rappels

---

*Document généré le 15 Avril 2026*
*Projet EBURNY MED - Application de gestion de rendez-vous médicaux*
