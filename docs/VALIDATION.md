# Validation — WB-03B.1

Date : **14 décembre 2026**. Environnement de construction : Linux, Node **v24.24.0**, npm **11.21.3**. Les commandes ci-dessous ne lancent ni application Athanase, ni OpenCode, ni base.

## Vérifications du parent

| Vérification | Résultat et portée |
| --- | --- |
| `npm run check` final | TypeScript strict PASS ; **20 tests PASS**, 0 échec, 0 ignoré |
| Capture et `verify` de la base Athanase fournie | 15 fichiers, 8 agents, 6 skills ; inventaire et SHA-256 vérifiés |
| `init` → `doctor` → `compose` sur cette base réelle | PASS statique ; configuration, modes, modèles, corps d'instructions et permissions conservés |
| Second projet synthétique | Préparation et composition testées, y compris chemins avec espaces |
| Ordre et répétitions | 216 règles globales + 819 de rôles ; 1 035 occurrences, 434 triplets distincts, 601 répétitions conservées |
| Absence de modification de la source | Les **1 171 fichiers** extraits sont identiques aux entrées correspondantes de l'archive source |

La réinstallation `npm ci --ignore-scripts --no-audit --no-fund` depuis le lockfile a également réussi avec accès au registre. L'essai optionnel `--offline` a retourné `ENOTCACHED`, faute de paquets déjà en cache ; il ne constitue pas un échec du code ou du lockfile. Une installation sans réseau n'est pas revendiquée.

La base est l'archive SHA-256 `39308aefacf6023f158733117f93d80e9d1bdd0827e79922c68262d6b6e69f85`. Son historique Git n'est pas disponible ; aucun HEAD, index ou commit n'est attesté.

## Revue indépendante de l'outil

Le reviewer a reproduit le typecheck et les **16 tests du candidat initial**, puis examiné le parser, les écritures et les comparaisons. Quatre écarts ont été identifiés et corrigés :

- ordre d'inventaire des ressources imbriquées d'un skill ;
- nom d'agent différent du nom de fichier accepté sans prise en charge ;
- normalisation de `glob`/`grep` au-delà de l'équivalence documentée ;
- alias V1 d'agents inline acceptés sans inventaire.

Le suivi indépendant a reproduit les **3 tests ciblés** couvrant ces quatre corrections et réexaminé les sondes originales. Les quatre findings sont fermés. Une première relance ciblée a rencontré une erreur de préparation `ENOENT` sur `/tmp`, avant assertions ; les mêmes contrôles ont réussi avec un répertoire temporaire accessible. Ce défaut d'environnement n'a pas été présenté comme un échec comportemental.

L'essai de composition sur la référence Athanase réelle a ensuite détecté une sérialisation YAML créant des alias pour des règles répétées. La génération explicite sans alias corrige ce défaut, sans autoriser les alias en entrée. Le parent a obtenu le check final à 20 tests ; le reviewer a reproduit **le test ajouté et la composition réelle**, puis confirmé l'égalité du candidat et de la référence. Ce défaut est fermé.

Verdict final de revue sur ce périmètre : **PASS, aucun finding ouvert**. Les suivis sont ciblés ; le reviewer ne revendique pas un nouveau check global complet après chaque correction.

## Revue de la méthode

L'auteur de la méthode a vérifié la structure : huit agents, six skills, quatre politiques, frontmatters, liens internes et absence de modèles/permissions/chemins propres à Athanase dans les gabarits génériques.

Un autre reviewer a lu les vingt fichiers de méthode et effectué une comparaison sémantique ciblée avec les sources Athanase. **PASS documentaire**, aucun finding matériel : atteignabilité, requalification, TDD, budgets, reprises, refus et logs sont conservés dans le périmètre décrit. Cela ne démontre ni l'équivalence textuelle exhaustive ni le comportement d'un agent en session.

## Suivi du 14 décembre 2026 (résultats rapportés par le propriétaire)

- Correctif de comparaison des descripteurs OpenCode V2 : `npm run check`, typecheck et 22/22 tests PASS sous Node 24.24.0. Ce résultat complète la campagne historique de 20 tests ci-dessus ; il n'est pas une nouvelle campagne indépendante.
- WB-03B.2a : [rapport de qualification externe séquentielle](NATIVE-QUALIFICATION-RESULTS.md). Deux candidats synthétiques, témoin et A1/B1/A2, 46 comparaisons de préfixes/suffixes sans divergence après normalisation ciblée des chemins. Qualification native globale INCOMPLETE.

- WB-03B.2b : [rapport des comportements natifs](NATIVE-BEHAVIOR-RESULTS.md), résultats rapportés par le propriétaire sur OpenCode 2.0.15 : skills A/B, décisions de permissions, routage simulé, marqueurs de prompt/skill, lectures autorisée/refusée, édition effective et refus spécifique chez explore. Le refus atypique de plan reste non qualifié quant à sa cause. Aucun nouveau check TypeScript ni revue indépendante revendiqués.

- WB-03B.2c : [rapport de coexistence](NATIVE-COEXISTENCE-RESULTS.md), résultats rapportés : 6/6 puis 11/11 tests du laboratoire, puis 4/4 nouveaux tests de couches ; trois campagnes natives terminées (`COEXISTENCE_INVENTORIES_SESSIONS_OK`, `COEXISTENCE_INFERENCE_TOOLS_OK`, `LAYERS_OBSERVED`). La décision de refus externe testée devient allow en contexte mixte ; aucune lecture effective dans ce contexte n’est revendiquée. Les 15 tests distincts du laboratoire ne constituent pas un nouveau check TypeScript.

## Ce qui reste à qualifier

- Chargement des nouveaux gabarits, skills, modèles et permissions par OpenCode.
- Garanties requises dans les contextes clients effectifs, notamment les collisions de couches et la séparation au-delà des scénarios synthétiques déjà observés.
- Refus et accès aux ressources non couverts par les sondes directes ; appels indirects via execute, accès réseau, modèles réels et hérités ; revue indépendante avant activation.
- Intégration dans une application consommatrice, tests PostgreSQL/S3/navigateur et performances applicatives.

`OFFLINE_OK`, `STATIC_PARITY_ONLY` et `PROJECT_SUFFIX_MATCH` sont volontairement distincts d'une qualification native complète. Aucune économie de tokens, de temps ou de coût n'est mesurée par ce lot. La campagne hors ligne initiale n'a réalisé aucun commit, push, déploiement, lancement OpenCode ou changement d'Athanase. Les lancements natifs ultérieurs sont documentés dans les rapports WB-03B.2a, WB-03B.2b et WB-03B.2c.
