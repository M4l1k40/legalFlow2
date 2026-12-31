# Tests de sécurité : SAST et DAST

## SAST (analyse statique du code, sans lancer l'application)

Exécutée à chaque Pull Request et à chaque push (`.github/workflows/security.yml`, appelé par `ci.yml`) :

| Outil | Ce qu'il cherche |
| --- | --- |
| **CodeQL** (Java et JavaScript, règles `security-extended`) | injections, contrôle d'accès, cryptographie faible, XSS… Résultats dans *Security → Code scanning*. |
| **Dependency Review** | dépendances vulnérables ajoutées par une Pull Request. |
| **Trivy** (code, images Docker, charts Helm) | vulnérabilités connues et mauvaises configurations. |
| **Gitleaks** | secrets (mots de passe, jetons) enregistrés par erreur dans Git. |

## DAST (analyse dynamique de l'application en marche)

Workflow `.github/workflows/dast.yml` : lancement manuel (*Actions → DAST → Run workflow*) et chaque dimanche.
Il démarre toute l'application avec Docker Compose puis l'attaque de l'extérieur :

1. `scripts/dast-api-checks.sh` — contrôles stricts (le workflow échoue) :
   - aucune route de l'API ne répond sans jeton ;
   - jeton aléatoire ou **non signé (`alg=none`)** refusé ;
   - un avocat ou une secrétaire reçoit 403 sur ce qui est réservé à l'administrateur ou à la plateforme ;
   - CORS : une origine étrangère n'est pas autorisée ;
   - `/actuator/env`, `/heapdump`, `/beans`, `/configprops` ne répondent pas, sur la passerelle comme sur chaque service.
   Et des avertissements (sans échec) sur les en-têtes de sécurité du site (CSP, X-Frame-Options, Referrer-Policy, X-Content-Type-Options).
2. **OWASP ZAP baseline** sur le site (`http://localhost:5173`) : analyse passive, rapport HTML et JSON dans l'artefact `dast-reports`.

### Limites connues
- Le DAST n'est pas dans la CI obligatoire (`ci-ok`) : il est long et peut signaler des points à corriger progressivement.
- ZAP n'analyse que le site vu de l'extérieur. Un scan actif authentifié de l'API demanderait une description OpenAPI des services, qui n'existe pas encore.
- Les contrôles d'isolation entre cabinets (un cabinet ne voit pas les données d'un autre) sont couverts par les tests d'intégration existants, pas par ce script.
