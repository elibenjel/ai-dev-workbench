# WB-03B.2c — Coexistence native observée

Les résultats ci-dessous sont **rapportés par le propriétaire** à partir de ses sorties terminal, sur l'installation OpenCode 2.0.15 / Node 24.24.0 (Linux/WSL) utilisée pour la qualification. Les réponses API et preuves brutes demeurent dans ses laboratoires privés ; elles n'ont pas été réanalysées intégralement ici. Les tests hors ligne du laboratoire vérifient ses composants, pas la sémantique du moteur OpenCode. Aucune revue indépendante de ce lot n'est revendiquée.

## Trois phases exécutées

| Phase | Commandes | Résultat rapporté | Dossier de preuves |
| --- | --- | --- | --- |
| Inventaires et sessions | `node --test lab/opencode/lab.test.mjs` puis `node lab/opencode/coexistence.mjs "$(type -P opencode)"` | 6/6 tests ; `COEXISTENCE_INVENTORIES_SESSIONS_OK` | `/tmp/wb-coexist.31SYi5` |
| Inférences et outils directs | `node --test lab/opencode/*.test.mjs` puis `node lab/opencode/coexistence-inference.mjs "$(type -P opencode)"` | 11/11 tests ; `COEXISTENCE_INFERENCE_TOOLS_OK` | `/tmp/wb-coexist-inference.3Bd6hI` |
| Couches locales et externes | `node --test lab/opencode/layers.test.mjs` puis `node lab/opencode/layers.mjs "$(type -P opencode)"` | 4/4 nouveaux tests ; `LAYERS_OBSERVED` | `/tmp/wb-layers.f6peWD` |

Les 15 tests distincts du laboratoire ont donc été exécutés avec succès au fil des campagnes, pas lors d'une nouvelle exécution globale unique chez le propriétaire. Les 22 tests TypeScript précédemment rapportés restent un résultat distinct.

### Deux serveurs simultanés

- HOME/XDG/TMP, PID, ports, authentification, projets et sessions distincts ; inventaires des agents et skills conformes en début et fin de campagne. `compare` conserve sa portée `PROJECT_SUFFIX_MATCH`.
- Consultation de sa session réussie et consultation de la session opposée introuvable (404 dans les deux sens) ; décisions de lecture propres aux profils ; aucune approbation persistante observée dans la phase 1.
- Deux paires d'inférences (lecture et skill) vers des fournisseurs simulés locaux, avec catalogue exclusivement local contrôlé avant chaque paire. Le rendez-vous retient la première réponse jusqu'à la réception des deux requêtes principales ; chevauchement des requêtes démontré, pas celui de l'exécution CPU des outils.
- Les résultats d'outils corrélés contiennent le marqueur propre et sont transmis au simulateur correspondant ; réponse finale synthétique observée ; aucun marqueur opposé ni marqueur interdit détecté dans le périmètre contrôlé. Consultations croisées de sessions encore 404 après chaque paire.
- Les arbres contrôlés restent inchangés. Cela n'atteste pas l'absence de toute modification de l'état système, ni l'isolation OS ou réseau.

## Coexistence des couches

Trois serveurs successifs : témoin externe A sur projet nu ; témoin local B sur projet configuré ; mixte A+B sur le même projet que le témoin local. Aucun prompt ni outil exécuté. Les inventaires contrôlés attendus sont 10 agents/4 skills pour chaque témoin et 12 agents/5 skills en mixte. Les deux couches sont visibles en mixte ; les identifiants distincts et les collisions sont contrôlés par les marqueurs de provenance. Le chemin et le contenu du skill en collision doivent être cohérents. Les deux témoins ont satisfait les assertions prévues.

| Configuration | Agent partagé | Skill partagé | Sources visibles (externe / locale) |
| --- | --- | --- | --- |
| Externe | externe | externe | oui / non |
| Locale | locale | locale | non / oui |
| Mixte | locale | locale | oui / oui |

Décisions natives de lecture, agent `build` :

| Ressource | Externe | Locale | Mixte |
| --- | --- | --- | --- |
| `wb-allowed.txt` | allow | allow | allow |
| `wb-layer-external-only.txt` | deny | allow | allow |
| `wb-layer-local-only.txt` | allow | deny | deny |
| `wb-layer-conflict.txt` | allow | deny | deny |

La configuration locale l'emporte pour les deux collisions de définitions testées. La protection de lecture externe testée n'est pas conservée en mode mixte. Dans les fixtures, la couche locale contient notamment une autorisation générale `read *`, et le conflit explicite est externe allow / local deny. Les observations ne démontrent ni une priorité universelle pour tous les types de configuration, ni l'ordre complet de toutes les contributions ; celui-ci est conservé dans les preuves brutes du laboratoire. Le changement de décision est observé, pas une lecture effective dans le contexte mixte. `LAYERS_OBSERVED` n'est pas un verdict d'acceptabilité de la politique mixte.

## Conséquences pour la future activation (orientation à valider)

- Respecter les exigences métier et conventions du projet client ; ne pas effacer ou réécrire sa configuration automatiquement. Les collisions de définitions et les écarts de permissions sont des changements explicites à examiner, même si les inventaires sont complets.
- Contrôler les garanties obligatoires dans le contexte effectif, pas seulement la référence externe. Si une protection requise ne peut être démontrée ou est neutralisée, refuser de déclarer ce profil prêt à activer. Une adaptation candidate ou un mécanisme distinct peut être proposé, avec revue et activation séparées. Ne pas traiter une préférence personnelle comme une garantie obligatoire.
- Aucun élargissement silencieux ; aucune modification de politique active pour débloquer un agent. Les règles importées ne sont pas corrigées pendant une migration annoncée à parité.
- Un serveur privé, des espaces XDG séparés et les permissions OpenCode ne constituent pas une isolation des fichiers, processus, secrets ou accès réseau au niveau OS. Ne pas déduire une garantie de confidentialité des marqueurs absents dans quelques échanges.

## État et risques résiduels

WB-03B.2c est terminé **sur le périmètre des trois scénarios**. Qualification native globale `INCOMPLETE`. Pas de lanceur actif, pas d'activation de la méthode générique, pas de migration Athanase. Aucune nouvelle preuve native ni réexécution des campagnes n'est demandée pour la mise à jour documentaire.

Prochain lot proposé WB-03B.2d : qualifier les appels indirects `execute` et les accès réseau pertinents, uniquement avec des fixtures inoffensives et un endpoint loopback contrôlé. Commencer par analyser les catalogues effectivement transmis dans les captures synthétiques disponibles ; ne pas inventer les signatures des outils internes. Comparer les contrôles positifs/négatifs, les décisions et les résultats réels, sans approuver ni assouplir une politique active. Une sonde locale n'établit pas une interdiction générale du trafic externe. Définir les exigences de confinement et le mécanisme OS si nécessaire, distinctement des permissions applicatives.

Avant toute activation réelle : établir les garanties requises, examiner les collisions du contexte cible, qualifier le routage des modèles réels et hérités (sans inférence distante non autorisée), revoir indépendamment les résultats et le candidat, puis obtenir l'acceptation requise. Le résultat atypique de `plan` en WB-03B.2b reste non expliqué ; le conserver comme tel. Ne pas imposer de campagnes applicatives sans rapport avec le changement de méthode.
