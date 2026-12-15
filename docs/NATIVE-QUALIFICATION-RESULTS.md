# WB-03B.2a — Résultats de chargement externe

Date : 14 décembre 2026. **Observations exécutées par le propriétaire**, sur Linux/WSL, Node 24.24.0, OpenCode 2.0.15 (installation pnpm). Les sorties de terminal ont été communiquées à ChatGPT ; les exports bruts restent chez le propriétaire. Ce rapport ne constitue pas une revue indépendante ni une nouvelle exécution des contrôles.

## Périmètre et verdict

Chargement externe séquentiel sur deux projets synthétiques sans configuration OpenCode locale concurrente, chacun avec deux agents et un skill capturés et composés par le CLI. La projection expérimentale conserve `opencode.jsonc` et place `agents/` et `skills/` directement sous `OPENCODE_CONFIG_DIR`. Les projets d'exécution contiennent seulement des fixtures inoffensives. HOME et XDG du laboratoire sont distincts des emplacements habituels et partagés entre les essais successifs ; chaque serveur a son propre TMPDIR, son port loopback et son mot de passe éphémère.

Verdict : **chargement externe séquentiel observé, WB-03B.2a terminé sur ce périmètre**. La qualification native globale reste `INCOMPLETE`. Pas de migration, de modification de politique active, de lancement de modèle ni de lanceur Workbench activé par ce lot.

## Résultats rapportés

| Contrôle | Témoin | A1 (reprise) | B1 | A2 |
| --- | --- | --- | --- | --- |
| Identité serveur et contexte | PASS | PASS | PASS | PASS |
| Inventaire | 7 natifs, 5 observations | 0 puis 9 | 0 puis 9 | 0 puis 9 |
| Rôles personnalisés | Aucun attendu | 2 A | 2 B | 2 A |
| Marqueurs du profil opposé dans l'export | Sans objet | Absents | Absents | Absents |
| Marqueurs des prompts attendus dans l'export | Sans objet | Présents | Présents | Présents |
| Chemin externe dans `/api/config` | Non contrôlé | Visible | Visible | Visible |
| Modes et modèles épinglés | Sans objet | MATCH | MATCH | MATCH |
| Suffixes des permissions projet | Sans objet | PROJECT_SUFFIX_MATCH | PROJECT_SUFFIX_MATCH | PROJECT_SUFFIX_MATCH |
| Inventaire et empreintes des fichiers ordinaires externes et projet | Non contrôlé | Inchangés | Inchangés | Inchangés |

`init` CREATED, `doctor` OFFLINE_OK avec `projectFilesMatch=true`, `compose` STATIC_PARITY_ONLY pour A et B. Chaque profil : 4 fichiers de référence, 5 règles globales, 2 règles par rôle, 9 occurrences, 6 triplets distincts, 3 répétitions, 1 skill. Le modèle fictif `example/reviewer` est comparé comme descripteur natif `{providerID,id}` ; le modèle hérité reste INHERITED_NOT_CHECKED.

Agents natifs observés : build, general, explore, compaction, title, summary, plan. Aucun modèle n'a été sollicité. Les contrôles d'intégrité portent sur les fichiers ordinaires inventoriés, pas sur l'ensemble des métadonnées ou de l'état du système.

## Préfixes et ordre des règles

Les empreintes brutes des neuf règles de préfixe des rôles personnalisés diffèrent entre A1, B1 et A2. Le propriétaire a exécuté un contrôle distinct de `compare`, substituant uniquement, pour `external_directory:allow`, les ressources exactement égales à `<TMPDIR serveur>/opencode/*` ou `<configuration externe>/*` par des marqueurs respectifs. Le chemin temporaire était vérifié dans `/api/info`, les chemins de configuration étaient ceux des expériences. Aucune autre règle, occurrence, position ou effet n'a été changé.

Résultat : 21/21 préfixes des agents natifs comparés au témoin, 21/21 suffixes globaux exacts, 4/4 comparaisons de préfixes personnalisés (A1/B1 et A1/A2 pour chacun des deux rôles), zéro divergence. `NORMALIZED_PREFIXES_MATCH` est un résultat de diagnostic, pas un nouveau statut du CLI. Les empreintes brutes et les exports d'origine restent conservés.

Dans chaque export, les cinq règles globales sont ajoutées après les règles natives : read * allow, read wb-denied-a.txt (ou b) deny, edit * deny, shell * deny, external_directory * deny. Cela ne démontre pas la décision effective du moteur. Notamment, read * allow suit les restrictions natives sur les fichiers .env ; une politique différente avec edit * allow (comme dans la référence Athanase) pourrait affecter plan/explore. Vérifier ces hypothèses sur des fixtures factices, dans des candidates distinctes, sans déduire une faille ni relâcher la politique active.

## Incidents et enseignements

- `api --standalone` a démarré `serve --stdio --port 0` selon les logs. Les deux invocations ont utilisé des processus distincts. `/api/agent` a retourné `{location,data:[]}`. Le premier parseur attendait un autre format.
- Premier essai `serve` sans authentification explicite : réponse info vide et HTTP 401 sur les routes suivantes ; non exploitable. Le sous-shell placé devant `||` a neutralisé l'arrêt attendu de `set -e`. Les scripts suivants utilisent un processus Bash séparé et des contrôles HTTP/JSON avant exploitation.
- Serveur explicite avec `OPENCODE_PASSWORD` éphémère et HTTP Basic `opencode` : `/api/info`, `/api/location`, `/api/agent` ont répondu 200. Le témoin a exposé les sept agents dès sa première observation, cinq fois de suite.
- Premier A1 : export vide, arrêt strict. A1 repris, B1 et A2 : 0 puis 9 agents à la deuxième observation, après une pause de deux secondes. L'état prêt ne se déduit donc pas de HTTP 200 ni de la résolution du contexte. La cause interne et une durée maximale universelle ne sont pas établies.
- Une nouvelle session de terminal a perdu les variables, pas les preuves. Reprendre par chemins explicites, contrôler les prérequis, conserver les échecs et ne pas réutiliser un dossier de sortie.

## Empreintes des rapports

Les SHA-256 suivants sont rapportés par `doctor`/`compare`, non recalculés ici à partir des exports bruts :

| Objet | SHA-256 |
| --- | --- |
| Référence A | `cebd2f722ad0b01f1eaa73cc7ee1e7cc3ce4087a0600a9cbbd92f89b13e47ce4` |
| Référence B | `662d6caa411e86177ed9f96a2736ecfa327784e88a7667b58e9f460ed01bd7d0` |
| Export A1 (reprise) | `4508e4cc72586c2d98b165cad4c64874519f783c5c09fa859753975f247ab5f3` |
| Export B1 | `c95c4a727916a38e962cc7f60c2f001e4b3a670d5775fd5ad14b9d772ef432a1` |
| Export A2 | `dab162725f2f182abe1501e4e8c9b8c10aa4eb4a84cfda36c66b1c8784495347` |

Conserver localement les exports bruts, commandes, rapports, échecs et journaux privés ; pas de copie des credentials ni de dump dans Git. Archive de travail de référence utilisée pour préparer le protocole : SHA-256 `05f269d64bad5970dcdb72bc40fc8c28297348a8c4c8891f2101bbd206222310` ; aucun rattachement à un commit attesté.

## Restant à qualifier

- WB-03B.2b : inventaire et chargement effectif des skills ; prompts effectivement transmis ; modèles réellement servis ; lectures positives, refus et priorité des règles (dont protections natives). Observer les événements d'outils, pas seulement la réponse textuelle du modèle ; modèle disponible choisi explicitement, budget fini, aucune approbation automatique.
- WB-03B.2c : coexistence simultanée, séparation des profils, collisions avec les couches locales/globales ; aucune isolation OS revendiquée.
- Revue indépendante des preuves, de la recette et des garanties avant activation. Migration réversible et lanceur ultérieurs ; ne pas toucher au setup actif Athanase. Aucun test applicatif n'est exigé pour cette mise à jour documentaire.
