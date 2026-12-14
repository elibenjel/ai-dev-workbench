# Architecture

## Trois couches

**Méthode personnelle.** `method/` définit les responsabilités, les workflows et les procédures chargées à la demande. Les modèles, commandes, noms d'environnements et chemins propres à un projet sont des paramètres d'adaptation.

**Adaptateur de projet.** Une référence capture les fichiers de setup explicitement pris en charge. Un profil local associe une copie de travail à cette référence. Les ressources et bibliothèques d'implémentations restent externes ; leur présence ne donne aucun droit de lecture ou d'écriture supplémentaire aux agents.

**Intégration OpenCode.** Le premier lot produit et inspecte des fichiers. Le futur lanceur devra vérifier version, couches actives, modèles, sources des skills et droits effectifs avant d'annoncer un profil actif. Cette intégration n'est pas encore implémentée.

## Circuit actuel

1. `readProject` lit une configuration racine JSONC/JSON, les agents Markdown directs et les dossiers de skills.
2. `snapshotFiles` conserve les octets originaux et leurs SHA-256. Aucun contenu n'est exécuté.
3. `factor` range les triplets identiques dans un dictionnaire et garde les séquences globales et par rôle. Il ne supprime aucune occurrence.
4. `verifySnapshot` compare inventaire, empreintes et expansion des séquences à la référence.
5. `checkProfile` compare également les fichiers source actuellement présents. Un nouvel agent ou un changement d'instruction invalide la capture.
6. `compose` reconstruit les fichiers et contrôle l'égalité sémantique avant d'écrire un dossier neuf.
7. `compareRuntime` examine un export fourni par l'opérateur. Une correspondance des séquences finales ne qualifie pas les règles supplémentaires ou le comportement des outils.

## Format de référence

`snapshot.json` porte l'identifiant, le périmètre et les empreintes des fichiers. `source/` garde leurs octets. `policy.json` contient un catalogue et les séquences d'identifiants. L'ensemble constitue une référence vérifiable, pas une signature de confiance : une personne pouvant remplacer tous les fichiers peut reconstruire un ensemble cohérent. Conserver l'origine et le contrôle de version dans le dépôt privé.

Les commentaires du YAML/JSONC restent dans les originaux. Les fichiers composés sont normalisés ; leurs valeurs, permissions, modèles et corps d'instructions restent identiques. Les fichiers annexes des skills sont recopiés.

## Frontières pratiques

- Aucune dépendance du client au Workbench. Le transfert d'une application à un autre développeur ne requiert pas ces outils.
- Aucun `child_process` dans le code de production du CLI ; ses tests peuvent démarrer le CLI sur leurs fixtures.
- Les fichiers de configuration peuvent contenir des chemins de machine : ils sont conservés sans substitution silencieuse. Les relocaliser sera un changement d'adaptateur explicite.
- Les vérifications de chemins préviennent les erreurs usuelles et les liens symboliques dans les entrées capturées. Le processus s'exécute avec les droits de son utilisateur ; ce n'est pas une défense contre un autre processus hostile modifiant les chemins en concurrence.
- Une autorisation shell OpenCode n'est pas confinée par les règles de l'outil natif `edit`. Toute future simplification doit conserver cette distinction.
- Les configurations des parents, globales, système, plugins, commandes, autres racines de compatibilité et instructions externes ne sont pas fusionnées par ce CLI. Une seconde configuration locale `.opencode/opencode.json(c)`, les agents inline (`agents` et alias V1 `agent`/`mode`) et un `name` d'agent différent de son nom de fichier sont refusés explicitement dans ce premier format.

## Choix techniques

Node 24.12+ exécute la syntaxe TypeScript effaçable. `tsc --noEmit` reste nécessaire : Node ne vérifie pas les types. JSONC et YAML sont lus par des parseurs maintenus, avec rejet des clés dupliquées et formats non pris en charge. Les tests utilisent le runner Node, des répertoires synthétiques possédés et des assertions sur les garanties observables.

Référence : [support TypeScript de Node 24](https://nodejs.org/download/release/latest-v24.x/docs/api/typescript.html), consulté le 14 décembre 2026.
