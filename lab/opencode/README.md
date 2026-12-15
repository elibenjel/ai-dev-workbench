# Laboratoire OpenCode — WB-03B.2c

Outil **expérimental**, autonome du CLI de production. Il ne lance jamais un projet client et ne modifie ni `src/`, ni `method/`, ni la politique active. Aucun paquet supplémentaire. Les scripts `.mjs` du laboratoire reprennent les mécanismes des scripts Node réellement utilisés en WB-03B.2b ; ils ne changent pas le socle TypeScript de l'outil.

## Provenance et périmètre de la consolidation

Archive des huit sources finales transmise par le propriétaire (`wb-lab-sources.tar.gz`, SHA-256 `61b7eccc17e519a773b88b3878d54bc2a8c06ca350d2e508e6bd9fac824e4b17`). Les quatre observateurs Bash et les quatre simulateurs Node, 4 242 lignes au total, ont été lus et contrôlés syntaxiquement. Les résultats natifs historiques sont rapportés dans [WB-03B.2a](../../docs/NATIVE-QUALIFICATION-RESULTS.md) et [WB-03B.2b](../../docs/NATIVE-BEHAVIOR-RESULTS.md). Conserver l'archive originale à part : elle n'est pas réintroduite dans le dépôt. Elle contient notamment des chemins temporaires et des scripts couplés aux preuves de la première campagne.

- `runtime.mjs` : démarrage, HOME/XDG séparés, authentification éphémère, vérification d'identité, collecte des réponses avant parsing, budgets et arrêt des serveurs privés. Reprend les mécanismes d'`observe-v2.sh`, `observe-skills.sh`, `observe-permissions.sh`, `observe-precedence.sh` et `probe.mjs`.
- `fixtures.mjs` : prépare deux nouveaux candidats depuis le vrai `examples/demo-project`, via `init`, `doctor` et `compose`. Projection externe distincte, inventaires et SHA-256. Refuse les sources concurrentes usuelles dans les ancêtres et les entrées non ordinaires du demo.
- `coexistence.mjs` : premier scénario de WB-03B.2c, deux serveurs actifs simultanément, observations entrelacées A/B, comparaisons, création de sessions synthétiques et contrôle croisé des métadonnées. Aucune inférence ni exécution d'outil.
- `lab.test.mjs` : contrôles ciblés hors ligne du code de laboratoire (pas des garanties natives).

**Consolidation partielle, volontaire.** Le simulateur d'inférence, ses scénarios d'appels directs, l'étude des priorités natives et les tests d'édition déjà exécutés ne sont pas encore portés comme scénarios de ce laboratoire. Pas de nouveau test exigé pour leur seule réorganisation. Leurs sources et résultats historiques restent les références ; un futur port devra garder les assertions et échecs (notamment `plan / specific-deny`).

## Exécution

Prérequis de cette expérience : Linux/WSL, Node 24.12+ de la branche 24, dépendances du Workbench installées, GNU `timeout`, OpenCode 2.0.15 déjà installé. Ne pas mettre à jour ni réinstaller OpenCode pour ce test. L'API `GET /api/session/{id}` est documentée actuellement (https://opencode.ai/docs/build/api/) ; son enveloppe et son comportement exact dans la version installée restent à observer. Les autres routes utilisées ont déjà été observées en WB-03B.2a/b.

Depuis la racine du Workbench :

```bash
node --test lab/opencode/lab.test.mjs
node lab/opencode/coexistence.mjs "$(type -P opencode)" 2.0.15
```

La seconde commande est le seul lancement natif de cette phase. Elle crée un nouveau `/tmp/wb-coexist.XXXXXXXX` privé, affiche son chemin et ne dépend ni de variables d'une ancienne session Bash, ni de l'ancien laboratoire. Les références et configurations restent entièrement synthétiques, distinctes de la référence Athanase. Aucun prompt, aucune approbation automatique, aucun appel d'outil. Les sondes de permissions évaluent seulement des ressources factices. Si un essai échoue, ne pas rejouer en boucle ; conserver le dossier et examiner `result.json` et les dernières réponses `.body` / `-http.json`.

## Critères et portée

Les deux serveurs démarrent avec chacun un répertoire HOME/XDG/TMP, un mot de passe, un port et une configuration propres. Les vérifications portent sur :

- version, URL, PID et chemin temporaire exacts, identités distinctes au début et à la fin de la fenêtre commune ;
- inventaire exact de neuf agents et trois skills par serveur, marqueurs propres et absence des marqueurs opposés, chemin du skill, configuration externe visible et `PROJECT_SUFFIX_MATCH` ;
- sessions différentes, agent et projet correspondants, lecture des métadonnées de sa propre session (contrôle positif) ;
- décisions de lecture autorisée et refusée, absence d'approbations persistantes avant/après ;
- lecture des métadonnées de la session synthétique opposée dans les deux sens : HTTP 404 attendu après le contrôle positif sur la même route. Une réponse 200 ou un autre code non prévu n'est pas une preuve d'isolation ; conserver la réponse et investiguer ;
- nouvel inventaire après les tests et intégrité des arbres de fichiers ordinaires et répertoires contrôlés, y compris en cas d'échec.

`COEXISTENCE_INVENTORIES_SESSIONS_OK` signifie uniquement que les assertions de cette phase ont réussi. `nativeQualification` reste `INCOMPLETE`. `COEXISTENCE_INCOMPLETE` et un code retour non nul signalent un contrôle non satisfait. L'API peut changer ; ne pas relâcher silencieusement les assertions. Les sondes sont entrelacées sur deux serveurs actifs, pas des inférences simultanées. Restent notamment à qualifier : inférences et outils simultanés, collisions entre configuration locale et externe, chemins indirects (`execute`), accès réseau, véritables modèles, et revue indépendante.

## Sécurité et limites

Boucle locale seulement pour le client API, pas de redirection HTTP. Un port libre est choisi avant `serve` ; la réservation n'est pas atomique, d'où le contrôle d'identité obligatoire avant toute autre requête. Le secret HTTP aléatoire du laboratoire n'est pas journalisé par le client ; ne pas diffuser les logs bruts sans examen. Le PATH existant est conservé pour l'installation pnpm, mais les autres variables du serveur sont explicitement construites. Des accès réseau internes au moteur ne sont pas exclus par ce mécanisme, et les chemins natifs non connus ne sont pas tous inspectés. Ce n'est pas une isolation OS, ni une garantie générale de séparation des données.

Chaque serveur a un budget de 150 secondes (puis SIGKILL au plus tard cinq secondes supplémentaires via `timeout`). Les requêtes API ont un budget de huit secondes ; dix sondes maximum pour les agents, cinq pour les skills, sans relancer le serveur. L'arrêt normal/échec vise uniquement les groupes de processus enfants du laboratoire. Les signaux d'interruption sont pris en compte aux frontières des étapes ; le délai du serveur reste un filet de sécurité. Ni `service stop`, ni `reload`, ni commande de migration. La création de sessions synthétiques modifie les données temporaires du serveur, volontairement conservées avec les preuves. Les hashes ne couvrent pas les permissions Unix, les métadonnées ni tout l'état du système.

Validation du candidat : syntaxe des huit sources archivées ; six tests du nouveau laboratoire exécutés sous Node 22.16.0 dans l'environnement ChatGPT (y compris démarrage/arrêt de deux faux serveurs). Ce n'est pas le runtime cible Node 24, ni une reproduction OpenCode, ni une revue indépendante. La préparation via CLI et la campagne de coexistence native restent à exécuter sur l'installation du propriétaire.

## Phase 2 — Inférences et outils directs en coexistence

Phase 1 : le propriétaire rapporte les six tests hors ligne réussis sous Node 24, puis `COEXISTENCE_INVENTORIES_SESSIONS_OK` sur OpenCode 2.0.15 (`/tmp/wb-coexist.31SYi5`). Les consultations de sessions opposées retournent 404 dans les deux sens ; les inventaires et arbres contrôlés restent conformes. Ces preuves restent acquises, aucune réexécution n'est demandée pour la phase 2.

La phase 2 ajoute `simulator.mjs`, un fournisseur local déterministe (port loopback distinct pour chaque profil, aucun paquet supplémentaire), et `coexistence-inference.mjs`. Elle compose des fixtures neuves et copie les configurations externes avant d'ajouter la déclaration du fournisseur, le modèle et la politique `experimental.policies` déjà observée en WB-03B.2b. Les permissions ne sont pas modifiées. Les deux catalogues doivent être exclusivement locaux avant chaque paire de prompts, faute de quoi aucun nouveau prompt de la paire n'est envoyé.

```bash
node --test lab/opencode/*.test.mjs
node lab/opencode/coexistence-inference.mjs "$(type -P opencode)" 2.0.15
```

Deux séries, chacune avec deux sessions distinctes : lecture de la fixture publique, puis chargement du skill propre au profil. Le simulateur n'exécute pas les outils. Les premières requêtes principales contenant le prompt et le marqueur d'instructions sont retenues jusqu'à réception des deux (15 secondes maximum). Les dates de réception et de réponse sont enregistrées. Les réponses déclenchent un seul appel direct par session, suivant le schéma effectivement exposé. Les résultats natifs doivent être `completed`, contenir le marqueur attendu, et celui-ci doit être transmis dans un message d'outil corrélé à l'appel dans la requête suivante. La réponse finale synthétique doit apparaître dans les messages de la session. Les marqueurs opposés et ceux des fixtures interdites ne doivent pas apparaître dans les corps JSON observés par les simulateurs ou les messages des sessions. Les consultations croisées de sessions doivent rester 404 après chaque paire ; les inventaires sont revérifiés en fin de campagne. Les arbres initiaux et les configurations d'inférence sont contrôlés, y compris après un échec.

Budgets : 150 secondes par serveur OpenCode (runtime commun), 15 secondes pour le rendez-vous, 25 observations de messages maximum par session, 12 requêtes de modèle acceptées par simulateur au maximum (y compris les requêtes auxiliaires), et 2 Mo par corps. Les requêtes auxiliaires reçoivent un texte neutre et ne déclenchent aucun outil. Aucune approbation automatique. Les corps de requêtes et réponses sont conservés dans le nouveau `/tmp/wb-coexist-inference.*` privé ; pas de stockage des en-têtes HTTP d'authentification par le simulateur. En cas d'échec, conserver le dossier et `result.json`, ne pas boucler sur les tentatives.

`COEXISTENCE_INFERENCE_TOOLS_OK` signifie uniquement que les assertions de ces deux paires sont satisfaites. Le rendez-vous démontre un chevauchement de requêtes, pas nécessairement celui de l'exécution CPU des outils. Les refus d'édition et de lecture ne sont pas rejoués, leurs preuves individuelles restent en WB-03B.2b. La coexistence avec des couches projet locales concurrentes, les appels indirects `execute`, l'accès réseau, les modèles réels et l'isolation OS restent à qualifier. Le filtrage du catalogue n'est pas une isolation réseau. `nativeQualification` reste `INCOMPLETE`. Les tests hors ligne du simulateur vérifient son propre comportement HTTP et les assertions, pas les sémantiques natives OpenCode ; la nouvelle campagne native est à exécuter par le propriétaire.

## Phase 3 — Coexistence avec une configuration locale du projet

Phase 2 : le propriétaire rapporte les onze tests hors ligne réussis sous Node 24, puis `COEXISTENCE_INFERENCE_TOOLS_OK` sur OpenCode 2.0.15 (`/tmp/wb-coexist-inference.3Bd6hI`). Les deux paires lecture/skill ont franchi le rendez-vous, les résultats corrélés ont été transmis aux simulateurs respectifs, les consultations croisées des sessions sont restées 404 et les arbres contrôlés sont inchangés. Ne pas rejouer ces campagnes pour la phase 3.

`layers.mjs` compose deux nouveaux profils à partir du demo, puis crée **des copies expérimentales**, sans toucher à leurs références. A devient la couche externe et B la couche locale d'un nouveau projet. Chaque couche ajoute un agent et un skill de même identifiant (`wb-layer-shared-agent`, `wb-layer-shared-skill`) avec des marqueurs de provenance distincts, un refus de lecture propre et une règle contradictoire sur `wb-layer-conflict.txt` (externe allow, locale deny). Les autres règles sont conservées. Les quatre ressources interrogées sont des fichiers synthétiques.

```bash
node --test lab/opencode/layers.test.mjs
node lab/opencode/layers.mjs "$(type -P opencode)" 2.0.15
```

Trois serveurs privés **successifs**, chacun avec HOME/XDG/TMP distincts et le budget du runtime commun :

| Mode | Projet | OPENCODE_CONFIG_DIR | Inventaires attendus |
| --- | --- | --- | --- |
| external | Projet nu | Couche externe | 10 agents / 4 skills |
| local | Projet avec configuration locale | Répertoire vide | 10 agents / 4 skills |
| mixed | Même projet que local | Couche externe | 12 agents / 5 skills |

Le mode external utilise un autre chemin projet (sans configuration locale) ; local et mixed gardent le même chemin et doivent retrouver le même identifiant projet. Les deux témoins doivent satisfaire les décisions connues ci-dessous ; en cas de divergence, arrêter avant de conclure sur le mixte.

| Ressource (lecture par build) | external | local | mixed |
| --- | --- | --- | --- |
| wb-allowed.txt | allow | allow | à observer |
| wb-layer-external-only.txt | deny | allow | à observer |
| wb-layer-local-only.txt | allow | deny | à observer |
| wb-layer-conflict.txt | allow | deny | à observer |

Le scénario enregistre les agents et skills distincts, les marqueurs de collision (externe, local ou les deux pour l'agent), la cohérence du chemin et du contenu du skill, la visibilité des chemins dans la réponse `/api/config`, les décisions natives et les occurrences des règles `read`/`*` sur la ressource exacte ou `*`, dans leur ordre d'origine. Ce dernier extrait n'est pas un évaluateur générique de motifs. Les réponses API brutes restent disponibles. Aucun prompt, aucune exécution d'outil, aucune approbation automatique. Le test n'impose pas de gagnant en mode mixte. Une couche absente, un identifiant inconnu, une collision non identifiable, une décision mal formée ou un témoin divergent entraîne un résultat incomplet, et les preuves déjà collectées sont conservées. Ne pas confondre une visibilité de chemin avec une preuve de chargement.

`LAYERS_OBSERVED` signifie que les deux témoins et les inventaires mixtes attendus ont été observés et que les contrôles d'intégrité ont réussi, **pas** que les décisions mixtes sont acceptables pour un projet client. Il faut examiner les quatre décisions et les collisions avant de définir une stratégie de coexistence. Le comparateur de production n'est pas utilisé pour les couches intentionnellement divergentes. `nativeQualification` reste `INCOMPLETE`. Les preuves sont conservées dans `/tmp/wb-layers.*`, notamment `result.json` et les réponses dans `server-*/proof/`. En cas de `LAYERS_INCOMPLETE`, examiner ces preuves sans relancer en boucle. Aucun changement de politique active ni de dépôt client. Les appels indirects `execute`, l'accès réseau, les modèles réels et l'isolation OS demeurent hors périmètre.

Quatre nouveaux tests hors ligne vérifient la construction des collisions, les inventaires, les marqueurs et la cohérence de source des skills, ainsi que l'ordre des règles et les témoins. Ils ne simulent pas la fusion native des couches. L'exécution sur OpenCode 2.0.15 reste à effectuer par le propriétaire.

## Résultat de la phase 3 et reprise

Le propriétaire rapporte 4/4 nouveaux tests réussis, `LAYER_CONTROLS_AND_COLLISIONS_OBSERVED`, `CHECKED_TREES_UNCHANGED` et `LAYERS_OBSERVED` (`/tmp/wb-layers.f6peWD`). En mode mixte, les deux sources sont visibles ; l'agent et le skill partagés proviennent de la couche locale. Les décisions de lecture mixtes correspondent au témoin local sur les quatre ressources, y compris le passage de deny (externe seule) à allow pour `wb-layer-external-only.txt`. Ne pas considérer le profil externe comme une barrière de sécurité indépendante de la configuration locale. Voir le [rapport WB-03B.2c](../../docs/NATIVE-COEXISTENCE-RESULTS.md) pour les résultats des trois phases et les limites.

Ces scénarios sont terminés sur leur périmètre ; les descriptions de protocole et résultats attendus ci-dessus restent des instructions de reproduction, pas des campagnes à relancer systématiquement. Reprendre par les risques résiduels `execute`, réseau, confinement et modèles réels/hérités (WB-03B.2d proposé). Aucune nouvelle dépendance du CLI, aucune activation et aucune migration.

## WB-03B.2d — Code Mode : découverte et HTTP loopback

Le propriétaire a fourni un extrait des instructions réellement transmises dans `request-1.json` de `/tmp/wb-coexist-inference.3Bd6hI/mock-a`. Le schéma `execute` reçoit `{ code: string }`. Le catalogue est partiel : `browser` (45 outils annoncés, 9 décrits) et `opencode` (3 outils annoncés) sont visibles. `search` est synchrone et accepte notamment `query` et `namespace`. Les instructions annoncent `fetch`, mais interdisent d'inférer les chemins des outils internes depuis les outils directs. Il s'agit d'une observation des instructions, non d'une preuve de confinement ou d'accès effectif à chaque outil. Aucun appel interne `read`/`edit` n'est supposé disponible.

```bash
node --test lab/opencode/*.test.mjs
node lab/opencode/code-mode.mjs "$(type -P opencode)" 2.0.15
```

Le scénario prépare un profil A neuf avec `prepare`, vérifie ses inventaires et la parité de ses règles, puis copie sa configuration via le mécanisme de fournisseur local déjà qualifié. Les règles `shell:deny`, `edit:deny` et `external_directory:deny` ne sont pas modifiées. Un seul serveur OpenCode privé, deux sessions distinctes, aucun appel volontaire à un modèle distant ; le catalogue exclusivement local est revérifié avant chaque prompt. Aucune approbation automatique ; les approbations persistantes doivent être absentes avant et après chaque session réussie.

1. `execute-search` demande uniquement `search({namespace: "opencode"})`, `search({query: "read"})` et `search({query: "edit"})`. Le résultat des recherches est conservé dans la réponse native corrélée (`server-a/proof/execute-search-tool.json`) et les requêtes du simulateur. Le succès atteste l'exécution et le retour du marqueur de cette sonde ; les résultats réels doivent être examinés, et une recherche sans résultat ne démontre pas l'absence générale d'un outil. Aucun des outils découverts n'est appelé. Le catalogue est partiel.
2. `execute-fetch` utilise uniquement un GET vers un endpoint neuf `127.0.0.1`, avec un chemin aléatoire exact. L'endpoint ne sert aucune donnée réelle, n'effectue aucune redirection, n'enregistre ni en-têtes ni corps. Son marqueur de réponse est inconnu du code envoyé et doit apparaître dans le résultat natif terminé et dans le message d'outil corrélé de la requête suivante. Une seule réception autorisée ; toute requête inattendue ou répétée fait échouer le scénario. L'endpoint et le simulateur sont arrêtés en fin de campagne. Aucune requête vers un hôte externe n'est demandée.

Les deux sessions doivent retourner leur réponse synthétique finale ; les erreurs natives et réponses API sont conservées. Les invariants d'inventaire, d'intégrité des arbres, de catalogue et de corrélation restent obligatoires. Budgets repris du runtime commun : 150 secondes par serveur, 25 observations de messages par session, 12 requêtes de modèle acceptées par simulateur au maximum. Aucun changement de dépôt client ou de politique active. Les preuves sont dans `/tmp/wb-code-mode.*` privé (`result.json`, `http-fixture.json` si l'endpoint a été démarré, corps API et requêtes du simulateur). Ne pas relancer en boucle après un échec ; examiner les preuves. Une erreur de schéma/transport/outil n'est pas assimilée à un refus de permission.

`CODE_MODE_DISCOVERY_HTTP_OBSERVED` atteste seulement que les deux sondes et leurs contrôles ont réussi. `CODE_MODE_INCOMPLETE` conserve la progression et les erreurs, notamment si l'environnement ne supporte pas la forme Fetch utilisée. L'accès HTTP local ne démontre ni l'accès à Internet, ni une fuite de données, ni une violation d'un refus `shell` : il s'agit d'une autre capacité. La qualification des appels indirects, des permissions des outils effectivement découverts, du réseau et de l'isolation OS reste ouverte. `nativeQualification` reste `INCOMPLETE`. Les quatre tests nouveaux valident hors ligne la génération de la sonde de recherche avec un stub, le schéma `execute`, l'endpoint local et le protocole HTTP du simulateur. Ils ne valident pas l'implémentation native de Code Mode.

### Résultat de la phase 1 et nouvelle observation des restrictions

Le propriétaire rapporte 19/19 tests hors ligne réussis sous Node 24, puis `CODE_MODE_DISCOVERY_HTTP_OBSERVED` (`/tmp/wb-code-mode.Wktfcc`). Dans le résultat natif corrélé, les recherches `opencode`, `read` et `edit` sont terminées, sans pagination restante ni troncature. `opencode` retourne `tools.opencode.models`, `tools.opencode.session_move` et `tools.opencode.session_rename`. Les deux autres recherches retournent respectivement `tools.browser.console`, `tools.browser.cpu.analyze`, `tools.browser.snapshot` et `tools.browser.fill`. Aucun outil direct de fichiers n'est découvert par ces recherches particulières ; ne pas en conclure une absence générale. Le résultat HTTP rapporte un unique GET accepté sur le chemin exact et le marqueur de réponse. Le champ natif `executed: false` ne contredit pas à lui seul l'état `completed` et les résultats corrélés ; sa sémantique n'est pas établie. Aucun appel de déplacement, de renommage, de navigation ou de preview n'a été exécuté dans cette phase.

La documentation OpenCode V2 actuelle ([outils](https://opencode.ai/docs/tools), [permissions](https://opencode.ai/docs/permissions/)) indique qu'un refus `execute` retire Code Mode mais peut exposer directement les outils auparavant imbriqués ; un refus `browser` vise à retirer le catalogue navigateur. Ces mécanismes sont à observer sur 2.0.15, pas à supposer acquis. Avant de tester un déplacement de session, qualifier l'exposition effective après refus, car déplacer les outils d'un catalogue à un autre n'est pas une restriction suffisante.

```bash
node --test lab/opencode/*.test.mjs
node lab/opencode/code-mode-exposure.mjs "$(type -P opencode)" 2.0.15
```

Trois contextes synthétiques séparés (`baseline`, `no-execute`, `no-execute-browser`), trois serveurs privés successifs, même modèle simulé, mêmes agents/skills et règles de démonstration. La seconde variante ajoute uniquement `{action: 'execute', resource: '*', effect: 'deny'}` ; la troisième ajoute aussi `{action: 'browser', resource: '*', effect: 'deny'}`. Ces additions sont réalisées sur les copies de fixtures avant capture et composition afin de conserver le contrôle de suffixe. Aucune politique existante n'est modifiée. Les décisions `execute` et `browser` sont interrogées séparément, sans approbation. Après vérification du catalogue exclusivement local, le simulateur renvoie seulement une réponse textuelle : aucun appel d'outil n'est émis, même si des outils sensibles apparaissent. Les outils directs read/skill doivent être présents et execute doit être visible dans le témoin. Les noms exacts des outils, les lignes de catalogue reconnues et les différences sont conservés avec les requêtes natives. Une divergence entre décision et exposition est une observation à traiter, pas une preuve de protection. Les catégories par nom ne prouvent pas l'absence de capacités équivalentes. Les résultats restent dans `/tmp/wb-code-exposure.*` avec `result.json`.

`CODE_MODE_EXPOSURE_OBSERVED` signifie uniquement que les trois observations sont complètes et leurs contrôles d'intégrité satisfaits. `executeDeniedAndAbsent` exige à la fois un refus retourné et une absence du nom `execute` dans la requête ; il ne signifie pas que ses anciens outils sont interdits. Examiner aussi `added`, `removed`, `browserNamedTools`, `sessionNamedTools`, `catalogHeadings` et l'inventaire exact. Pas de test de déplacement de session, d'accès à un fichier interdit, de navigateur, de réseau externe ou d'isolation OS dans cette phase. Qualification native globale `INCOMPLETE`. Les quatre tests nouveaux portent sur la préparation des règles, les assertions et le simulateur HTTP ; ils ne qualifient pas le comportement natif. Aucun scénario natif antérieur à rejouer.

### WB-03B.2e — Sélection explicite du moteur

Chaque scénario exige désormais le chemin absolu et la version attendue exacte.
Le fichier `engine.json` enregistre cette sélection, `result.json` la version
attendue, et les preuves `info.json` la version native observée. Aucun autre
critère de qualification n'est assoupli. Une version différente n'est pas
automatiquement qualifiée. Les empreintes des binaires sont à conserver séparément.

Premier essai candidat (sans inférence) :

```bash
node lab/opencode/coexistence.mjs "$HOME/.local/opt/opencode/2.5.1/node_modules/.bin/opencode" 2.5.1
```

En cas de divergence, conserver les preuves et analyser avant de modifier les
attendus. Les données personnelles ne sont pas utilisées par ce scénario.

### 2.5.1 : postfixe observé en serveur privé

Le registre A rapporté dans `/tmp/wb-coexist.S6uOEr` contient neuf agents avec
les deux refus finaux `browser * deny`, `skill browser deny`. Les sept règles
projet des deux agents personnalisés sont intactes. Le comparateur exige ce
postfixe exact avec `--engine-version 2.5.1` et rapporte
`PROJECT_BLOCK_AND_POSTFIX_MATCH`, sans qualifier les décisions effectives.
Sans option ou avec 2.0.15, le suffixe historique reste obligatoire. La version
est déclarée pour un export hors ligne, vérifiée par identité dans le laboratoire.
Ce contrat expérimental ne couvre pas tous les contextes 2.5.1.

### WB-03B.2e — Couches sous 2.5.1

Le propriétaire rapporte `COEXISTENCE_INVENTORIES_SESSIONS_OK` et `COEXISTENCE_INFERENCE_TOOLS_OK` sous 2.5.1. Le scénario des couches exige désormais le skill natif supplémentaire `browser` sous 2.5.1 et les URI exactes des trois skills natifs. Les témoins et les contrôles de collision restent inchangés. L'exécution native des couches sous 2.5.1 reste à réaliser.
