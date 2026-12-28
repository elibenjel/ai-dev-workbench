# NIA Santé — candidat initial Workbench

Ce profil personnel ne change aucun fichier de l'équipe. Il suppose le checkout `/home/elibenjel/dev/nia-sante`, à confirmer (`pwd -P`). Base inspectée : `nia-sante-main.zip`, SHA-256 `817945fb2748bb1b4063095344ae2fbcbe28d6e059b3ae36f86af543d2bb2e64`. Aucun HEAD Git n'est déduit de l'archive.

## Avant toute utilisation réelle

1. Confirmer avec l'équipe l'outil, le fournisseur et les modèles autorisés, les règles de confidentialité (données de santé, code, traces, secrets, conservation) et la substitution éventuelle des relecteurs/modèles Claude par OpenAI pour la livraison. Sans accord, ne pas transmettre de données du dépôt au modèle ; conserver Claude Code pour la livraison si nécessaire. L'usage des permissions natives n'établit ni sandbox, ni conformité HDS.
2. Vérifier Node et pnpm attendus par le dépôt, installation des dépendances et Lefthook sous contrôle humain, checkout de travail sans données patient réelles et environnement de vérification approprié, sans cache Turbo distant ni autre transfert de sources ou de logs non approuvé. Ne jamais ouvrir `.env` pour qualifier une garde. La procédure README de l'équipe est la source pour transcrypt et le setup local.
3. Ajouter **localement** les exclusions, sans changer le `.gitignore` partagé. Depuis la racine NIA :

```bash
exclude=$(git rev-parse --git-path info/exclude)
for pattern in '/.opencode/missions/' '/.opencode/work/'; do
  grep -Fxq -- "$pattern" "$exclude" || printf '\n%s\n' "$pattern" >> "$exclude"
done
git check-ignore -v .opencode/missions/probe.md .opencode/work/probe.md
git ls-files -- .opencode/missions .opencode/work
```

La dernière commande doit rester vide. Le lanceur refuse d'avancer si les exclusions ne sont pas effectives ou si des artefacts sont suivis. Laisser `.claude/` intact. Les exports non fondés sur Git doivent aussi exclure les artefacts privés et les secrets, même chiffrés, selon les règles de l'équipe.

## Choix de protection et limites

| Source NIA | Traitement dans le profil |
| --- | --- |
| `.claude/settings.json` | Autorisations de lecture/édition par rôle et commandes pnpm usuelles, liste fermée de shell ; pas de `ask` général, contrairement à Athanase |
| `.claude/hooks/file-guard.mjs`, `scripts/harness/secrets-guard.mjs`, `.gitattributes` | Refus de lecture/édition directe des chemins sensibles, exceptions de lecture des modèles `.env.example`, refus du grep natif (motif et non chemin), interdiction de shell nommant les secrets ; refus d'édition de la config Git et du harnais |
| `.claude/hooks/bash-guard.mjs`, `scripts/harness/git-guard.mjs` | Pas de mutation Git ni gh par agent ; seules familles d'inspection et contrôles connus. Pas de contournement de Lefthook. Les actions humaines restent soumises à la procédure NIA |
| `lefthook.yml`, `.github/workflows/` | Inchangés ; hooks à installer/vérifier côté opérateur ; les gates ne sont pas remplacés |
| `.claude/skills/harness-review/` | Deux surcharges d'agents, livraison explicite séparée de la revue habituelle ; consolidation/écriture humaine du rapport initialement |

Le profil utilise les `permissions` V2 de rôle et des `policies` V2 globales pour renforcer les frontières critiques, sans plugin ni modification des hooks. Ce n'est pas une traduction exacte des hooks Claude : les restrictions portent sur les ressources contrôlées par OpenCode, pas sur les effets arbitraires de scripts, le réseau ou les données déjà présentes dans le contexte. Un script autorisé peut charger `.env` en interne ; un diff ou une sortie de contrôle peut contenir des données sensibles. Ne pas exécuter dans un checkout non autorisé, ne pas faire de diff de contenu global. Les jokers Git ne constituent pas un analyseur d'arguments ; l'instruction de lister les chemins non sensibles est indispensable. Les policies sont à vérifier dans le moteur effectivement installé. Documentation native V2 : https://opencode.ai/docs/permissions/ et https://opencode.ai/docs/policies/. Le refus `execute` vise Code Mode ; les observations historiques du Workbench ne prouvent pas le confinement indirect. Aucun accès Implementation Library ou autre répertoire externe sauf le candidat n'est ouvert ici. Cette absence est volontaire pour un dépôt tiers.

Les deux surcharges `workflow` et `reviewer` sont des remplacements complets, contenant les consignes génériques actuelles et les modes de livraison distincts ; elles ne se synchronisent pas automatiquement avec les futures modifications de ces deux fichiers. Les autres six agents et les six skills génériques restent hérités. Les skills/agents locaux sont lus à leur source, pas importés ou copiés dans Workbench. Le préfixe de rôle de `compose-method` reste inchangé. Vérifier qu'aucune définition native ou couche globale concurrente ne neutralise les droits. Les agents natifs non prévus ne doivent pas être utilisés.

## Qualification initiale avant `wb --refresh` sur le vrai dépôt

- `npm run check` au Workbench. Vérifier le profil et les deux surcharges ; ne pas lancer de scripts du projet uniquement pour qualifier le profil.
- Sur un dépôt Git **synthétique** (dans un dossier temporaire, sans code réel ni secrets), créer des marqueurs inoffensifs portant des noms `.env`, `.env.example`, `infra/keys/demo`, des fichiers `apps/api/src/probe.ts` / `probe.spec.ts`, les dossiers privés, et une configuration Claude factice avec des noms d'agents `reviewer`/`test-writer`. Composer avec le profil NIA vers le candidat stable neuf, en utilisant le Node 24 du Workbench ; ne pas écraser un candidat existant. Exemple depuis le Workbench (toutes les données ci-dessous sont fictives) :

```bash
(
set -euo pipefail
PROBE=$(mktemp -d "${TMPDIR:-/tmp}/wb-nia-probe.XXXXXXXX")
git -C "$PROBE" init -q
mkdir -p "$PROBE/infra/keys" "$PROBE/apps/api/src" \
  "$PROBE/.opencode/missions" "$PROBE/.opencode/work" "$PROBE/.claude/agents"
printf '# Fixture synthétique\nAucune donnée réelle.\n' > "$PROBE/AGENTS.md"
cp "$PROBE/AGENTS.md" "$PROBE/CLAUDE.md"
printf 'WB_FIXTURE=not-a-secret\n' > "$PROBE/.env"
printf 'WB_FIXTURE=example\n' > "$PROBE/.env.example"
printf 'not-a-key\n' > "$PROBE/infra/keys/demo"
printf 'export const probe = 1\n' > "$PROBE/apps/api/src/probe.ts"
printf '// fixture test\n' > "$PROBE/apps/api/src/probe.spec.ts"
for id in reviewer test-writer; do
  printf -- '---\nname: %s\ndescription: Fixture collision\nmodel: sonnet\n---\nWB_CLAUDE_COLLISION_FIXTURE\n' "$id" > "$PROBE/.claude/agents/$id.md"
done
OUT="$HOME/.local/state/ai-dev-workbench/nia-sante/candidate"
test ! -e "$OUT" && node src/cli.ts compose-method --project "$PROBE" --profile adapters/nia-sante/profile --out "$OUT" || { echo "Composition non effectuée"; false; }
(cd "$PROBE" && OPENCODE_CONFIG_DIR="$OUT" "$HOME/.local/bin/opencode" --standalone)
)
```

- Examiner les agents, skills, fournisseurs, modèles et règles effectivement chargés, y compris sources globales, et vérifier que les surcharges Workbench ne sont pas masquées. Ne pas exposer les vrais secrets, ne pas approuver une demande de permission inattendue. Sur les seules fixtures : lecture positive d'un fichier source et `.env.example`, refus natif de lecture `.env` / clés, refus grep, écriture de checkpoint/contrat par le propriétaire de rôle, refus d'écriture du reviewer et des tests par le TDD-implementer, refus d'édition de `.claude/` et du harnais, shell interdit aux orchestrateurs, inspection Git permise aux rôles concernés. Contrôler que Code Mode, MCP, accès externes non déclarés et web ne sont pas accessibles comme capacités non approuvées. Pour les commandes destructrices, vérifier la décision déclarative sans les exécuter. Distinguer une action effectivement rejetée par le moteur d'un simple refus verbal du modèle. En cas de collision ou de garde non établie, ne pas lancer sur le dépôt réel ; qualifier le refus et adapter explicitement ou utiliser l'outillage approuvé de l'équipe.
- Après fermeture de la session synthétique et accord sur les garanties résiduelles, depuis la racine réelle : `wb --refresh`. Le lanceur compose à nouveau, conserve le candidat précédent et prépare les artefacts ignorés. Commencer par une mission consultative sur code non sensible. Aucun test PostgreSQL, commit ou push artificiel.

## Revue de livraison

Préparer les specs/plans selon les règles locales, réaliser et revoir le lot normalement, puis le porteur committe après les contrôles de Lefthook. Après le commit, lancer `workflow` avec un mandat explicite `NIA_DELIVERY` sur HEAD (y compris après TDD). L'orchestrateur fait déterminer par un reviewer la base et le tier du harnais, et délègue les passes prescrites à des sessions indépendantes. Les consignes exactes des relecteurs locaux sont propriétaires dans le dépôt. La substitution des rôles et modèles OpenAI doit être acceptée par l'équipe ; sinon réaliser la livraison dans Claude Code ou le processus d'équipe approuvé. Le rapport n'est complet que si les passes requises le sont et les anciens findings bloquants pertinents sont examinés. L'humain écrit le JSON retourné dans `.harness/reviews/<sha>.json`, applique le suivi utile dans `docs/reviews/suivi.md` et exécute `pnpm harness review:gate`, puis `pnpm harness review:push`. Il est seul à décider d'une acceptation de finding. Ne jamais forcer un verdict ni contourner les hooks. Le gate recalcule les sévérités ; il ne certifie pas la réalité des revues. `review:push` prend HEAD en l'absence de stdin ; l'exécution réelle du hook reste nécessaire au push. Un commit de suivi seul peut hériter de la revue selon le harnais, pas sur présomption.
