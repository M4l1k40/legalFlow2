# Plateforme : inscription, validation des cabinets, annuaire

Le **platform-service** (`:8091`, base `platform_db`) gère tout ce qui précède l’entrée dans un cabinet.

## Les deux inscriptions

### Client (`POST /api/public/clients/register`)

```json
{ "firstName": "Amina", "lastName": "Benali", "email": "amina@example.com", "phone": "+212611111111",
  "password": "Passw0rd!x", "acceptTerms": true, "locale": "fr" }
```

1. Validation (mot de passe 8–72 caractères avec lettre + chiffre, téléphone, CGU acceptées).
2. Compte créé dans Keycloak : rôle **`PLATFORM_CLIENT`**, action requise **`VERIFY_EMAIL`**, `emailVerified=false`.
3. Keycloak envoie l’e-mail de confirmation. **Tant que le lien n’est pas ouvert, la connexion est refusée** (« Account is not fully set up »).
4. Si l’envoi échoue, le compte est supprimé (l’utilisateur peut recommencer avec la même adresse).

### Cabinet (`POST /api/public/firms/apply`, multipart)

Deux parties : `data` (JSON, `application/json`) et `license` (PDF / PNG / JPEG, 5 Mo max).

Champs : `firmName`, `barAssociation`, `licenseNumber`, `registrationNumber`, `foundedYear`, `address`, `city`, `country`, `phone`, `contactEmail`, `website`, `description`, `practiceAreas[]`, `adminFirstName`, `adminLastName`, `adminEmail`, `adminPhone`, `locale`, `certifyAccuracy`.

Contrôles : type **et signature réelle** du fichier (`%PDF`, PNG, JPEG), doublon de numéro de licence ou d’e-mail du responsable → `409`. La candidature est `PENDING` ; un accusé de réception est envoyé. Le justificatif est stocké dans une table à part (jamais chargé par les listes).

## Validation par l’administrateur de la plateforme (`PLATFORM_ADMIN`)

| Route | Effet |
|---|---|
| `GET /api/platform/admin/stats` | Compteurs (candidatures, cabinets actifs, demandes) |
| `GET /api/platform/admin/applications?status=` | Liste |
| `GET /api/platform/admin/applications/{id}/license` | Justificatif |
| `POST /api/platform/admin/applications/{id}/approve` | **Crée le cabinet** (nouvel identifiant = `lawFirmId`), crée dans Keycloak le compte administrateur du cabinet (rôle `ADMIN`, attribut `lawFirmId`), envoie l’e-mail pour **définir son mot de passe** (valable 3 jours) |
| `POST /api/platform/admin/applications/{id}/reject` | Refus motivé + e-mail au candidat |
| `GET /api/platform/admin/firms`, `PATCH .../firms/{id}/status` | Suspendre / réactiver un cabinet dans l’annuaire |

Si une étape de la validation échoue (Keycloak, e-mail), **le compte créé est supprimé** : une candidature n’est jamais validée à moitié.

**L’« espace » du cabinet** est l’isolation par `lawFirmId` : dès que le compte administrateur existe, il peut créer avocats, secrétaires et clients (page *Utilisateurs*, `user-service`). Rien d’autre à provisionner.

## Annuaire et demandes de service

| Route | Rôles | Effet |
|---|---|---|
| `GET /api/platform/firms?q=&city=&area=` | tout utilisateur connecté | Cabinets **actifs** uniquement ; aucune donnée interne (justificatifs, responsable) |
| `POST /api/platform/service-requests` | `PLATFORM_CLIENT` | Demande à un cabinet ; une seule demande en attente par cabinet |
| `GET /api/platform/service-requests/mine` · `POST .../{id}/cancel` | `PLATFORM_CLIENT` | Suivi / annulation |
| `GET /api/platform/service-requests/firm?status=` | `ADMIN`, `LAWYER`, `SECRETARY` | Demandes **de leur cabinet** uniquement |
| `POST .../{id}/accept` | idem | Voir ci-dessous |
| `POST .../{id}/decline` | idem | Refus (+ e-mail) |

**Acceptation** (`accept`), dans cet ordre : fiche client créée dans le cabinet (`client-service`, avec le jeton du membre du cabinet — les règles d’accès habituelles s’appliquent ; avocat responsable = l’avocat qui accepte, ou celui choisi par la secrétaire / l’administrateur) → attributs Keycloak `lawFirmId` + `clientId` → rôle `PLATFORM_CLIENT` remplacé par `CLIENT` → demande `ACCEPTED` → autres demandes en attente du client annulées → e-mail. Rejouable : si la fiche existe déjà (même e-mail), elle est réutilisée. Après reconnexion, le jeton du client porte son cabinet.

## Sécurité des routes publiques

* Limitation de débit : **10 envois / 10 minutes par IP** (`PUBLIC_RATE_LIMIT_MAX`, `PUBLIC_RATE_LIMIT_WINDOW`), `429` au-delà ; l’IP est lue dans `X-Forwarded-For` posé par la gateway.
* Validation stricte (Bean Validation) ; les messages d’erreur ne révèlent pas de données internes.
* L’annuaire exige une connexion ; l’espace plateforme exige `PLATFORM_ADMIN`.
* Tests : `PlatformSecurityTest` (qui peut appeler quoi), `FirmApplicationServiceTest`, `ServiceRequestServiceTest`, `ClientRegistrationServiceTest`, `PublicRateLimitFilterTest`, et le parcours complet `infrastructure/scripts/e2e-platform.py`.
