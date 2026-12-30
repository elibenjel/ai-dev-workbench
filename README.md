# AI Dev Workbench

Méthode personnelle de développement assisté par agents, avec adaptation par projet. **Version 0.1.0 — WB-03B.1 : préparation et parité hors ligne.**

Ce dépôt contient un outil TypeScript/Node fonctionnel, huit rôles et six skills génériques en préparation, ainsi qu'une référence de la configuration Athanase du 14 décembre 2026. Il se clone à côté des applications. Les applications n'en dépendent ni pour leur installation, ni pour leurs tests, ni pour leur exécution.

## Démarrer

Prérequis : Node **24.12 ou ultérieur dans la branche 24.x**, npm. Les fichiers TypeScript s'exécutent directement avec Node ; `tsc` vérifie les types séparément.

```bash
npm ci
npm run check
npm run ai-dev -- --help
npm run ai-dev -- verify --snapshot adapters/athanase/reference
```

Les deux petites dépendances d'exécution servent à lire correctement JSONC et YAML : `jsonc-parser` et `yaml`. Le lockfile fixe leurs versions. TypeScript et les types Node sont des dépendances de développement. L'installation télécharge les dépendances depuis le registre npm ; les contrôles fonctionnent ensuite sans modèle, service applicatif, compte, clé, base de données ou OpenCode.

## Préparer son profil local

Depuis ce dépôt, avec les chemins correspondant à ta machine :

```bash
npm run ai-dev -- init \
  --project "$HOME/dev/athanase" \
  --out "$HOME/.local/share/ai-dev-workbench/projects/athanase-001" \
  --id athanase

npm run ai-dev -- doctor \
  --profile "$HOME/.local/share/ai-dev-workbench/projects/athanase-001/profile.json"

npm run ai-dev -- compose \
  --profile "$HOME/.local/share/ai-dev-workbench/projects/athanase-001/profile.json" \
  --out "$HOME/.local/share/ai-dev-workbench/candidates/athanase-001"
```

`init` lit uniquement la configuration racine, les agents et les skills du projet. Il crée un profil privé et sa référence dans un **nouveau dossier extérieur** au projet. `doctor` vérifie la référence et sa concordance avec ces fichiers actuels. `compose` crée un candidat extérieur et vérifie l'égalité des valeurs de configuration, des permissions ordonnées, des modes, des modèles et des corps d'instructions.

Les dossiers déjà présents sont refusés ; choisir un nouveau suffixe pour une nouvelle capture ou génération. Les chemins contenant des espaces sont pris en charge. Ces commandes ne modifient pas le projet, n'activent pas OpenCode et n'exécutent pas les commandes contenues dans sa configuration.

## Ce que contient cette version

| Partie | Utilité | État |
| --- | --- | --- |
| `src/` | Capture, intégrité, factorisation ordonnée, composition, contrôle du profil, comparaison d'un export natif | Implémenté, tests hors ligne |
| `method/` | Huit rôles, six skills, politiques de tests, diagnostics, logs, reprise et revue | Gabarits génériques ; activés sur le pilote |
| `adapters/athanase/` | Référence exacte des 15 fichiers de setup de l'archive récente et catalogue de règles | Vérification statique disponible |
| `examples/demo-project/` | Second projet synthétique pour essayer la préparation | Exemple hors ligne ; modèle fictif |
| `docs/` | Architecture, adaptation, qualification native et suite du travail | Guides opératoires |

La commande `compose` utilise **les instructions importées de la référence**. La commande distincte `compose-method` utilise les gabarits de `method/`. Cela permet de séparer la vérification d'équivalence de la généralisation des instructions et des changements de droits.

La référence Athanase comporte **1 035 occurrences de permissions**, représentées par **434 triplets distincts** et des séquences d'identifiants. Les **601 occurrences répétées sont conservées** à leur position. Une règle répétée peut compter dans une politique ordonnée : ce nombre ne désigne pas 601 protections supprimables.

## Commandes

| Commande | Effet |
| --- | --- |
| `init --project … --out … --id …` | Créer profil local + référence + catalogue de permissions |
| `capture --project … --out … --id …` | Créer uniquement une référence transportable, sans chemin projet local |
| `verify --snapshot …` | Vérifier les fichiers, leurs empreintes et l'expansion du catalogue |
| `doctor --profile …` | Ajouter la vérification de concordance avec les fichiers actuels du projet |
| `compose --profile … --out …` | Écrire un candidat neuf dont la couche projet est sémantiquement équivalente |
| `compose-method --project … --profile … --out …` | Préparer la méthode générique avec un profil explicite |
| `compare --snapshot … --runtime … [--home …]` | Comparer les modes, modèles épinglés et séquences finales de règles dans un export JSON fourni |

Tout échec retourne un code non nul. `OFFLINE_OK` qualifie exclusivement le contrôle statique. `PROJECT_SUFFIX_MATCH` laisse toujours la qualification native **INCOMPLETE** : préfixes, agents natifs, prompts, skills et refus effectifs restent à examiner.

## Lancement quotidien (WB-03D)

Le lanceur externe `bin/wb` est distinct du CLI de préparation. Voir
[installation et usage](docs/LAUNCHER.md). Implementation Library est le premier
profil actif : composition et consultation externe observées par le propriétaire.
La qualification de sécurité reste incomplète selon [la décision d'acceptation](docs/QUALIFICATION-ACCEPTANCE.md).
Athanase conserve son lancement historique.

Le lanceur indépendant `bin/wbzip` centralise les exports Git personnels vers
`/tmp` (état courant ou `HEAD`), avec exclusion des artefacts privés. Voir
[installation, usage et limites](docs/LAUNCHER.md#export-zip-personnel).

## Suite de lecture

- [START_HERE](START_HERE.md) pour travailler sur le Workbench.
- [Architecture](docs/ARCHITECTURE.md) et [adaptateur de projet](docs/PROJECT-ADAPTER.md).
- [Validation et limites](docs/VALIDATION.md).
- [Feuille de route](docs/ROADMAP.md).
- [Passage vers les deux dépôts personnels](docs/INSTALLATION.md).

Le dépôt est destiné à un usage personnel privé. Aucune licence publique de redistribution n'a été choisie automatiquement. Les profils locaux, ressources client et traces de sessions restent hors des dépôts partagés.
