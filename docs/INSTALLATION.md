# Installer les deux dépôts personnels

Extraire chaque archive dans un dossier neuf, par exemple `~/dev/ai-dev-workbench` et `~/dev/implementation-library`. Les archives contiennent leur dossier racine. Elles ne contiennent ni `node_modules`, ni dépôt `.git`, ni identifiants GitHub.

## Vérification

Dans chacun des deux dossiers :

```bash
npm ci
npm run check
```

Utiliser Node 24.12+ dans la branche 24.x. Les projets qui reprendront du code de référence gardent leur propre version de Node et leur propre chaîne de compilation.

## GitHub

Créer deux dépôts GitHub personnels **privés**, initialement vides. Depuis chaque dossier neuf et après examen de son contenu :

```bash
git init -b main
git add -- .
git diff --cached --check
git diff --cached --stat
```

Examiner l'index puis effectuer le premier commit et raccorder le remote privé choisi avec les instructions de GitHub. Ces commandes supposent le dossier neuf de l'archive ; ne pas les réutiliser dans un checkout contenant d'autres changements. Aucune création GitHub, opération Git ou publication n'a été effectuée par cette livraison.

Le dépôt Workbench contient une référence technique privée d'Athanase. Pour une future publication du cœur générique, retirer ou isoler les adaptateurs de projets privés et revoir la licence. Les ressources client restent à l'extérieur.

## Premiers essais

Commencer avec `verify --snapshot adapters/athanase/reference`. Le chemin réel d'Athanase n'est pas nécessaire pour ce contrôle.

Pour essayer le circuit sur le second projet sans toucher à l'application :

```bash
npm run ai-dev -- init \
  --project "$PWD/examples/demo-project" \
  --out "$HOME/.local/share/ai-dev-workbench/projects/demo-001" \
  --id demo

npm run ai-dev -- doctor \
  --profile "$HOME/.local/share/ai-dev-workbench/projects/demo-001/profile.json"

npm run ai-dev -- compose \
  --profile "$HOME/.local/share/ai-dev-workbench/projects/demo-001/profile.json" \
  --out "$HOME/.local/share/ai-dev-workbench/candidates/demo-001"
```

Le modèle de l'exemple est fictif : ce projet vérifie uniquement la préparation hors ligne. Utiliser ensuite `init` avec le vrai dépôt Athanase pour capturer son état actuel. Si des fichiers ont évolué depuis l'archive, la nouvelle capture représente cet état ; elle ne remplace pas automatiquement la référence livrée ni sa revue.
