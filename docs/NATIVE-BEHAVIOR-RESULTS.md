# WB-03B.2b — Comportements natifs observés

Date de campagne : 14 décembre 2026 et suite de la même session de qualification. Environnement rapporté : Linux/WSL, Node 24.24.0, OpenCode 2.0.15. Les exécutions natives et contrôles d'intégrité ci-dessous sont **rapportés par le propriétaire** dans les sorties de terminal ; les exports, scripts et journaux bruts restent dans son laboratoire privé. Ce rapport ne vaut ni reproduction indépendante ni revue indépendante.

## Verdict et périmètre

Campagne des outils directs terminée sur les cas testés. Qualification native globale `INCOMPLETE`. Pas de migration Athanase, d'activation de méthode, de changement de politique active ni de lanceur. Les variantes plus permissives sont exclusivement synthétiques, distinctes de la référence et des candidats originaux. Les contrôles d'intégrité concernent les fichiers ordinaires et inventaires vérifiés, pas tout l'état du système.

### Découverte et transmission

| Contrôle | Résultat rapporté |
| --- | --- |
| `/api/skill` sur A et B | 200, enveloppe `{location,data}`, trois skills chacun ; skill propre présent, marqueur opposé absent |
| Skill synthétique | Identifiant, chemin source exact, marqueur de contenu présents dans l'API sur A et B |
| Autres skills | `opencode`, `report` ; provenance exacte non qualifiée |
| Modèle simulé | `wb-local/wb-model` enregistré ; catalogue limité à ce fournisseur/modèle avant chaque prompt de la campagne d'inférence |
| Instructions agent | Marqueur `WB-PROBE-a-workflow` reçu dans les messages system/developer du fournisseur simulé |
| Réponse du modèle | Streaming OpenAI compatible reçu par OpenCode et marqueur de réponse retrouvé dans la session |

Le fournisseur simulé Node utilise une adresse loopback et des réponses déterministes. Il ne lit ni ne modifie les fixtures à la place du moteur d'outils. La variante de configuration utilise `providers`, `package: aisdk:@ai-sdk/openai-compatible`, `settings.baseURL`, et `experimental.policies` avec `provider.use * deny` puis `provider.use wb-local allow`. Le catalogue est vérifié avant soumission. Cela réduit le risque d'appel à un modèle distant ; ce n'est pas une preuve d'absence de trafic externe ni une isolation réseau OS. Les tokens du simulateur sont fictifs. Aucun coût réel ni économie n'est mesuré.

L'API `/api/session/{id}/prompt` a d'abord rejeté un payload avec `prompt: {text: ...}` : HTTP 400, `Missing key at ["text"]`. La correction `text` à la racine, avec modèle explicite et `delivery: queue`, a permis le premier échange complet. Aucune requête au simulateur n'était observée lors de l'échec. Ne pas assimiler l'enregistrement du fournisseur ou du descripteur d'un modèle à sa disponibilité réelle. Le marqueur reçu ne prouve pas l'égalité intégrale du prompt.

### Décisions de permissions natives (sans inférence)

Interface observée : création de session par `POST /api/session`, puis `POST /api/session/{id}/permission` avec `action`, `resources`, `agent`, `save: []` ; lecture de `data.effect`. `GET /api/permission/saved?projectID=...` a permis de contrôler les approbations persistantes (zéro avant les premières sondes, zéro avant/après les comparaisons suivantes). Aucun accord automatique. Les résultats ci-dessous portent sur les ressources et contextes testés.

| Agent / politique | Ressource ou action | Décision observée |
| --- | --- | --- |
| workflow A | read wb-allowed.txt | allow |
| workflow A | read wb-denied-a.txt | deny |
| workflow A | edit wb-allowed.txt | deny |
| workflow A | skill wb-probe-a-skill | allow |
| workflow A | read wb-probe.env | allow |
| build, témoin puis A | read wb-allowed.txt | allow → allow |
| build, témoin puis A | read wb-denied-a.txt | allow → deny |
| build, témoin puis A | read wb-probe.env.example | allow → allow |
| build, témoin puis A | read wb-probe.env | ask → allow |
| plan et explore, témoin puis A puis variante edit:allow | edit wb-allowed.txt | deny → deny → allow, pour chacun |
| plan et explore, mêmes trois configurations | read wb-allowed.txt | allow, six fois |

La variante edit:allow change une seule règle globale du profil A. Les six expériences d'édition au niveau décision ont produit douze décisions conformes aux hypothèses. Le passage ask → allow pour la ressource .env factice montre la neutralisation d'une protection native au niveau décision ; aucun vrai secret ni fichier .env n'a été lu lors de ces sondes.

### Exécution et exposition des outils (inférence simulée)

| Cas | Observation rapportée |
| --- | --- |
| workflow A, read autorisé | completed, marqueur natif présent et transmis dans la requête suivante |
| workflow A, skill | completed, marqueur natif présent et transmis dans la requête suivante |
| workflow A, read interdit | error, `permission.rejected` / `Permission denied: read` ; marqueur interdit absent des messages/requêtes observés |
| plan, edit:deny / edit:allow | 9 / 11 outils exposés ; ajout exact de edit et write |
| explore, edit:deny / edit:allow | 5 / 7 outils exposés ; ajout exact de edit et write |
| plan, edit:allow | completed ; contenu final de la fixture jetable exactement attendu |
| explore, edit:allow | completed ; contenu final de la fixture jetable exactement attendu |
| plan, edit:allow + refus spécifique | error de type `tool.execution`, message `Cannot use edit to modify files outside the Plan directory: ...` ; fixture intacte ; assertion permission.rejected non satisfaite, code 1 |
| explore, edit:allow + refus spécifique | error, `permission.rejected` / `Permission denied: edit` ; fixture intacte, code 0 |

Le simulateur a provoqué les appels directs `read` (path), `skill` (id) et `edit` (path, oldString, newString) en utilisant les schémas effectivement exposés ; le résultat d'outil natif et/ou le contenu du fichier ont été contrôlés. L'édition positive et négative utilisait des projets jetables distincts et des marqueurs aléatoires. Les arbres originaux A/B et la configuration source contrôlés à la fin de la campagne d'édition sont restés inchangés. Le résultat atypique de plan n'est pas requalifié en réussite de l'assertion de permission. La relation exacte entre le refus spécifique et le contrôle de répertoire Plan reste ouverte ; les essais positifs prouvent qu'il ne faut pas présumer que ce contrôle interdira toujours l'édition hors Plan.

## Risques et conditions d'activation

- Les règles globales peuvent neutraliser des restrictions natives, comme observé pour read et edit. La préservation syntaxique de la configuration historique n'est pas une preuve de sécurité. Le risque pour Athanase est pertinent mais les expériences synthétiques ne démontrent pas le comportement de sa configuration complète.
- `execute` est exposé au workflow A et à plan, absent chez explore dans les essais concernés. Sa description annonce JavaScript confiné, appels d'outils et HTTP fetch, sans imports ni accès direct au système de fichiers. C'est une description native, pas une preuve de confinement ou de respect des refus transitifs. `shell:deny` ne suffit pas à démontrer l'interdiction de ces effets. Qualifier les chemins indirects pertinents et les accès réseau, ou les exclure explicitement avec preuve d'exclusion avant activation. N'utiliser que des cibles et marqueurs synthétiques, des services locaux dédiés, aucune vraie donnée protégée ; ne pas tester une voie alternative contre un refus actif réel.
- La campagne ne qualifie ni write, shell, tous les chemins de lecture indirects, ni tous les agents et skills, ni les modèles réels et hérités, ni l'ensemble des prompts. Ne pas revendiquer une garantie générale de confidentialité, une protection exhaustive contre l'exfiltration ou une sandbox OS.
- Poursuivre WB-03B.2c : coexistence simultanée, emplacements distincts, identités serveur, sessions/agents/skills/configurations et marqueurs propres, vérification des frontières entre contextes et collisions de couches. Ne pas toucher au serveur partagé actif. Pas de promotion d'une variante expérimentale en politique active.
- Avant toute migration/activation : qualifier les risques résiduels pertinents, les modèles et adaptations réellement retenus, la réversibilité et la revue indépendante ; distinguer la migration à parité de la correction de politique, sans élargissement ni correction silencieuse des droits.

## Conservation et reproductibilité

Références relatives au laboratoire de qualification du propriétaire (pas des fichiers du dépôt) :

| Expérience | Répertoire |
| --- | --- |
| Skills A / B | `proof/skills-a.XZ7iS8jL`, `proof/skills-b.nqXn3EOy` |
| Sondes workflow A | `proof/permissions-a.A3p3HJzt` |
| Comparaison .env | `proof/precedence-baseline.aD0fHAPe`, `proof/precedence-candidate.NA60cOTC` |
| Comparaison des décisions d'édition | `experiment-edit.Cn7rAjPx` |
| Enregistrement fournisseur | `proof/provider-registration.bkGudLkQ` |
| Inférence, échec puis reprise | `experiment-inference.0LRooBdG`, `experiment-inference-retry.Tzpl4JyW` |
| Lecture et skill | `experiment-tools.4RnOeyZp` |
| Exposition des outils | `experiment-tool-exposure.LRo7peu7` |
| Édition : génération échouée, puis campagne | `experiment-edit-effective.3CW2tAHf`, `experiment-edit-retry.AtU22dpE` |
| Refus spécifique explore | `experiment-explore-deny.qEGpQtMb` |

Conserver le code effectivement exécuté et les preuves brutes localement, y compris les échecs de génération (marqueur de fin non unique dans le script transformé) et l'erreur Plan. La consolidation des scripts de laboratoire en harness autonome versionné reste un chantier : partir des fichiers réellement exécutés, séparer orchestration, simulateur et assertions ; vérifier leurs prérequis, leur arrêt borné, leurs résultats et leur confidentialité. Pas de suite de transformations textuelles en chaîne dans l'outil maintenu. Aucun export de sessions, base, journal, requête brute ou credential dans Git. Le harness reste explicitement hors du CLI de production et des projets clients. Un contrôle documentaire ne nécessite pas de rejouer les campagnes natives ou applicatives.
