# PDF Lawyer AI

Plateforme SaaS qui permet d'**uploader des documents PDF juridiques**, de **discuter avec une IA** contextualisée sur le contenu du fichier, et d'**éditer vos PDF** (annotations, texte, surlignage, signature) — le tout avec authentification, abonnements Stripe et interface multilingue.

> **Statut :** Public Beta

---

## Table des matières

- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Base de données](#base-de-données)
- [Lancement en local](#lancement-en-local)
- [Scripts disponibles](#scripts-disponibles)
- [Structure du projet](#structure-du-projet)
- [Plans et limites](#plans-et-limites)
- [API principales](#api-principales)
- [Éditeur PDF](#éditeur-pdf)
- [Internationalisation](#internationalisation)
- [Tests](#tests)
- [Déploiement](#déploiement)
- [Avertissement légal](#avertissement-légal)

---

## Fonctionnalités

| Fonctionnalité | Description |
|---|---|
| **Upload de PDF** | Stockage sécurisé via Supabase Storage, avec quotas par plan |
| **Chat IA documentaire** | Questions/réponses sur le contenu du PDF via OpenRouter (Claude Sonnet) |
| **RAG par document** | Indexation du texte PDF en chunks, recherche par pertinence mot-clé |
| **Historique de chat** | Conversations persistées par document et par utilisateur |
| **Éditeur PDF** | Annotations, édition de texte natif, surlignage et signature (plan Life) |
| **Abonnements Stripe** | Plans Basic (gratuit), Pro (mensuel) et Life (accès à vie) |
| **Authentification** | Kinde Auth avec callback post-login |
| **Multilingue** | Interface en anglais, français, allemand, espagnol, coréen et japonais |
| **Mode maintenance** | Page de maintenance avec bypass secret pour les webhooks actifs |

---

## Stack technique

| Couche | Technologie |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Langage | TypeScript |
| UI | React 19, Tailwind CSS 4, Radix UI, Framer Motion |
| Base de données | PostgreSQL (Supabase) + [Prisma](https://www.prisma.io/) |
| Auth | [Kinde Auth](https://kinde.com/) |
| Stockage fichiers | Supabase Storage |
| Paiements | [Stripe](https://stripe.com/) (Checkout + Webhooks) |
| IA | [OpenRouter](https://openrouter.ai/) + Vercel AI SDK |
| PDF | `react-pdf`, `pdf-lib`, `unpdf`, `pdf-parse` |
| Tests | [Vitest](https://vitest.dev/) |

---

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│   Client    │────▶│  Next.js API │────▶│   PostgreSQL    │
│  (React)    │     │   Routes     │     │   (Prisma)      │
└─────────────┘     └──────┬───────┘     └─────────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌────────────┐
        │  Kinde   │ │ Supabase │ │ OpenRouter │
        │  Auth    │ │ Storage  │ │    (IA)    │
        └──────────┘ └──────────┘ └────────────┘
                           │
                      ┌────┴────┐
                      │ Stripe  │
                      └─────────┘
```

**Flux principal :**

1. L'utilisateur s'authentifie via Kinde.
2. Il upload un PDF → stocké dans Supabase Storage, enregistré en base via Prisma.
3. Le PDF est indexé (extraction de texte → chunks en base).
4. Le chat IA récupère les chunks pertinents (RAG) et génère une réponse streamée.
5. Les abonnés Life accèdent à l'éditeur PDF avec persistance des opérations et export.

---

## Prérequis

- **Node.js** 20+
- **npm** (ou pnpm/yarn)
- Compte [Supabase](https://supabase.com/) (PostgreSQL + Storage)
- Compte [Kinde](https://kinde.com/) (authentification)
- Compte [Stripe](https://stripe.com/) (paiements)
- Clé API [OpenRouter](https://openrouter.ai/) (chat IA)

---

## Installation

```bash
# Cloner le dépôt
git clone https://github.com/VOTRE_ORG/PDFLAWYERAI.git
cd PDFLAWYERAI

# Installer les dépendances
npm install

# Copier le fichier d'environnement
cp .env.example .env.local
```

Renseignez ensuite toutes les variables dans `.env.local` (voir section ci-dessous).

---

## Variables d'environnement

Copiez `.env.example` vers `.env.local` et configurez :

| Variable | Description |
|---|---|
| `DATABASE_URL` | URL de connexion PostgreSQL (pooler Supabase) |
| `DIRECT_URL` | URL de connexion directe PostgreSQL |
| `NEXT_PUBLIC_APP_URL` | URL publique de l'app (ex. `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé service role Supabase (serveur uniquement) |
| `KINDE_*` | Configuration Kinde Auth (issuer, client ID/secret, redirects) |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe |
| `STRIPE_WEBHOOK_SECRET` | Secret du webhook Stripe |
| `OPENROUTER_API_KEY` | Clé API OpenRouter |
| `OPENROUTER_CHAT_MODEL` | Modèle IA (défaut : `anthropic/claude-sonnet-4.6`) |
| `OPENROUTER_PDF_ENGINE` | Moteur de parsing PDF (`cloudflare-ai`, `mistral-ocr`, `native`) |
| `MAINTENANCE_MODE` | `true` pour activer la page de maintenance |
| `MAINTENANCE_BYPASS_SECRET` | Secret pour accéder au site en maintenance (`/?bypass=SECRET`) |

> **Important :** ne commitez jamais `.env.local` ou d'autres fichiers contenant des secrets.

---

## Base de données

### Prisma

```bash
# Générer le client Prisma
npm run db:generate

# Pousser le schéma vers la base
npm run db:push
```

### Migrations Supabase

Appliquez les migrations SQL dans `supabase/migrations/` via le CLI Supabase ou le SQL Editor du dashboard :

```bash
supabase db push
```

Les migrations couvrent notamment :
- Row Level Security (RLS) sur les tables `User`, `File`, `PdfChunk`
- Bucket de stockage `files`
- Tables `DocumentChatMessage`, `BillingEvent`, `PdfEditOperation`

### Extension pgvector (optionnel)

Pour activer les embeddings vectoriels :

```bash
# Exécuter le script SQL
psql $DATABASE_URL -f prisma/add-pgvector.sql
```

---

## Lancement en local

```bash
# Serveur de développement
npm run dev
```

L'application est accessible sur [http://localhost:3000](http://localhost:3000).

Pour tester les webhooks Stripe en local, utilisez [Stripe CLI](https://stripe.com/docs/stripe-cli) :

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhooks
```

---

## Scripts disponibles

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de développement Next.js |
| `npm run build` | Build de production (Prisma generate + Next build) |
| `npm run start` | Démarrer le serveur de production |
| `npm run lint` | Lancer ESLint |
| `npm run format` | Formater le code avec Prettier |
| `npm run format:check` | Vérifier le formatage |
| `npm test` | Exécuter les tests Vitest |
| `npm run test:watch` | Tests en mode watch |
| `npm run db:generate` | Générer le client Prisma |
| `npm run db:push` | Synchroniser le schéma Prisma avec la base |

---

## Structure du projet

```
PDFLAWYERAI/
├── prisma/
│   ├── schema.prisma          # Modèles de données (User, File, PdfChunk, etc.)
│   └── add-pgvector.sql         # Extension pgvector
├── supabase/
│   └── migrations/              # Migrations SQL (RLS, storage, chat)
├── public/                      # Assets statiques
├── src/
│   ├── app/                     # App Router Next.js
│   │   ├── api/                 # Routes API (chat, upload, stripe, editor…)
│   │   ├── dashboard/           # Espace utilisateur (preview, edit-pdf, profile)
│   │   ├── pricing/             # Page tarifs
│   │   └── checkout/            # Flux de paiement Stripe
│   ├── Components/              # Composants UI partagés
│   ├── features/
│   │   └── pdf-editor/          # Module éditeur PDF (hooks, utils, composants)
│   ├── lib/                     # Logique métier (RAG, subscription, stripe, i18n)
│   ├── messages/                # Fichiers de traduction (en, fr, de, es, ko, ja)
│   ├── contexts/                # Contextes React (langue)
│   └── middleware.ts            # Auth Supabase + mode maintenance
├── .env.example                 # Template des variables d'environnement
├── tailwind.config.ts
├── vitest.config.ts
└── next.config.ts
```

---

## Plans et limites

| Plan | Uploads/mois | Taille max | Questions/doc | Éditeur PDF |
|---|---|---|---|---|
| **Basic** (gratuit) | 3 | 10 Mo | 5 | Non |
| **Pro** (mensuel) | 50 | 25 Mo | 30 | Non |
| **Life** (à vie) | Illimité | 50 Mo | Illimité | Oui |

La logique des quotas est centralisée dans `src/lib/subscription.ts`.

---

## API principales

| Route | Méthode | Description |
|---|---|---|
| `/api/files/upload` | POST | Upload de PDF |
| `/api/files/[fileId]/process` | POST | Indexation RAG d'un PDF |
| `/api/chat` | POST | Chat IA streamé sur un document |
| `/api/chat/[fileId]/history` | GET | Historique de chat par document |
| `/api/stripe/checkout-sessions` | POST | Création d'une session Stripe Checkout |
| `/api/stripe/webhooks` | POST | Webhooks Stripe (abonnements, paiements) |
| `/api/editor/[fileId]/operations` | GET/POST | Opérations d'édition PDF |
| `/api/editor/[fileId]/export` | GET | Export PDF avec modifications appliquées |
| `/api/user/me` | GET | Profil et plan de l'utilisateur |
| `/api/upload/usage` | GET | Quotas et usage mensuel |

---

## Éditeur PDF

Module réservé aux abonnés **Life**. Documentation détaillée dans [`src/features/pdf-editor/README.md`](src/features/pdf-editor/README.md).

**Capacités :**
- Ajout de texte superposé
- Modification du texte natif du PDF
- Surlignage rectangulaire
- Signature manuscrite (image)

**Stack :** `react-pdf` (rendu client) + `pdf-lib` (export serveur), avec undo/redo et persistance des opérations en base.

---

## Internationalisation

Langues supportées : **en**, **fr**, **de**, **es**, **ko**, **ja**.

Les traductions sont dans `src/messages/`. La locale est stockée dans un cookie `locale` et gérée via `src/lib/i18n.ts`.

---

## Tests

```bash
# Exécuter tous les tests
npm test

# Mode watch
npm run test:watch
```

Les tests unitaires couvrent actuellement les utilitaires de l'éditeur PDF (`src/features/pdf-editor/utils/`).

---

## Déploiement

Le projet est conçu pour être déployé sur **Vercel** (ou tout hébergeur compatible Next.js).

**Checklist :**

1. Configurer toutes les variables d'environnement sur la plateforme de déploiement.
2. Mettre à jour `NEXT_PUBLIC_APP_URL`, `KINDE_SITE_URL` et les URLs de redirect Kinde.
3. Configurer le webhook Stripe vers `https://votre-domaine.com/api/stripe/webhooks`.
4. Appliquer les migrations Supabase sur la base de production.
5. Vérifier que le bucket `files` existe dans Supabase Storage.

---

## Avertissement légal

PDF Lawyer AI est un **outil d'assistance documentaire**. Il ne remplace pas un avocat ou un conseil juridique professionnel. Les réponses générées par l'IA doivent être vérifiées par un professionnel du droit avant toute prise de décision.

Consultez les pages [`/legal`](src/app/legal/page.tsx), [`/terms`](src/app/terms/page.tsx) et [`/cookies`](src/app/cookies/page.tsx) pour les conditions d'utilisation.

---

## Licence

Projet privé — tous droits réservés.
