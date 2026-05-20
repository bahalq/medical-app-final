# 🏥 Microservices Médicaux — JWT Auth

Architecture microservices Node.js + Docker avec authentification JWT.

## Stack

| Composant | Image / Tech | Port |
|---|---|---|
| API Gateway | Nginx:alpine | 80 |
| Auth Service | Node 18 + JWT + bcrypt | 3003 |
| Service Rendez-vous | Node 18 + RabbitMQ | 3000 |
| Service Patients | Node 18 | 3001 |
| Service Notifications | Node 18 + RabbitMQ consumer | 3002 |
| MongoDB | mongo:6.0 | 27017 |
| RabbitMQ | rabbitmq:3.12-management | 5672 / 15672 |

---

## Démarrage en 3 commandes

```bash
# 1. Cloner / décompresser le projet
cd microservices-medical

# 2. Lancer tout le stack
docker compose up --build

# 3. Vérifier
curl http://localhost/health
# → {"status":"ok","gateway":"nginx"}
```

Attendre ~30s que MongoDB et RabbitMQ soient prêts.

---

## Structure du projet

```
microservices-medical/
├── docker-compose.yml
├── nginx/
│   └── nginx.conf
├── mongo-init/
│   └── init.js              ← seed admin user + collections
├── service-auth/
│   ├── Dockerfile
│   ├── package.json
│   └── index.js
├── service-rendezvous/
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js
│   └── middleware/auth.js   ← JWT middleware
├── service-patients/
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js
│   └── middleware/auth.js
├── service-notifications/
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js
│   └── middleware/auth.js
└── postman-collection.json
```

---

## Test avec Postman — Étape par étape

### Étape 1 — Importer la collection

1. Ouvrir Postman
2. **Import** → glisser `postman-collection.json`
3. La collection **"Microservices Médicaux — JWT"** apparaît avec 4 dossiers

### Étape 2 — Login (obtenir le token)

Exécuter la requête **"2. Login — Admin"** :

```
POST http://localhost/auth/login
Content-Type: application/json

{
  "email": "admin@medical.com",
  "password": "Admin1234!"
}
```

Le script de test copie automatiquement le token dans la variable `{{token}}`.
Tu verras dans la console Postman : `Token saved: eyJhbGci...`

### Étape 3 — Tester les routes protégées

Toutes les requêtes des dossiers Rendez-vous, Patients et Notifications utilisent
`Authorization: Bearer {{token}}` automatiquement.

**Ordre recommandé :**
1. `POST /api/rendezvous` → crée un RDV, sauvegarde `{{rdv_id}}`
2. `GET /api/rendezvous` → liste tous les RDV
3. `PUT /api/rendezvous/{{rdv_id}}` → modifie le statut
4. `GET /api/notifications` → voir l'événement CREE arrivé via RabbitMQ
5. `DELETE /api/rendezvous/{{rdv_id}}` → supprime

### Étape 4 — Run Collection (tous les tests)

1. Clic droit sur la collection → **Run collection**
2. Vérifier que l'ordre est respecté (Login avant les routes protégées)
3. Cliquer **Run Microservices Médicaux**
4. Résultat attendu : tous les tests verts ✅

---

## Compte par défaut (créé par mongo-init/init.js)

| Champ | Valeur |
|---|---|
| Email | admin@medical.com |
| Password | Admin1234! |
| Rôle | admin |

---

## Créer un nouveau compte

```
POST http://localhost/auth/register
Content-Type: application/json

{
  "nom": "Karimi",
  "prenom": "Sara",
  "email": "sara@medical.com",
  "password": "Password123!",
  "role": "medecin"
}
```

Rôles disponibles : `admin`, `medecin`, `patient`

---

## Routes complètes

### Auth (public)
| Méthode | Route | Description |
|---|---|---|
| POST | /auth/register | Créer un compte |
| POST | /auth/login | Connexion → retourne JWT |
| POST | /auth/verify | Vérifier un token |

### Rendez-vous (JWT requis)
| Méthode | Route | Description |
|---|---|---|
| GET | /api/rendezvous | Lister tous |
| GET | /api/rendezvous/:id | Détail |
| POST | /api/rendezvous | Créer |
| PUT | /api/rendezvous/:id | Modifier |
| DELETE | /api/rendezvous/:id | Supprimer |

### Patients (JWT requis)
| Méthode | Route | Description |
|---|---|---|
| GET | /api/patients | Lister tous |
| GET | /api/patients/:id | Détail |
| POST | /api/patients | Créer |
| PUT | /api/patients/:id | Modifier |
| DELETE | /api/patients/:id | Supprimer |

### Notifications (JWT requis)
| Méthode | Route | Description |
|---|---|---|
| GET | /api/notifications | 50 dernières |
| GET | /api/notifications/event/:type | Filtrer par CREE / MODIFIE / SUPPRIME |

---

## Interfaces utiles

- **RabbitMQ UI** → http://localhost:15672 (admin / admin123)
- **MongoDB** → mongodb://localhost:27017

---

## Arrêt et nettoyage

```bash
# Arrêter
docker compose down

# Arrêter + supprimer les volumes (reset complet)
docker compose down -v
```

---

## Variables d'environnement

Modifier dans `docker-compose.yml` :

```yaml
JWT_SECRET=medical_super_secret_2024   # ← changer en production !
JWT_EXPIRES_IN=24h
```
