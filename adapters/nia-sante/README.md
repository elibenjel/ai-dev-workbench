# NIA Santé — profil Workbench

Ce profil personnel ne change aucun fichier de l'équipe. Il suppose le checkout `/home/elibenjel/dev/nia-sante`, à confirmer (`pwd -P`). Base inspectée : `nia-sante-main.zip`, SHA-256 `817945fb2748bb1b4063095344ae2fbcbe28d6e059b3ae36f86af543d2bb2e64`. Aucun HEAD Git n'est déduit de l'archive.

## Conditions d’utilisation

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

La dernière commande doit rester vide. Le lanceur refuse d'avancer si les exclusions ne sont pas effectives ou si des artefacts sont suivis. Laisser `.claude/` intact. Les exports doivent aussi exclure les artefacts privés et les secrets, même chiffrés. Utiliser `wbzip` ou `wbzip --committed` depuis le checkout nommé `nia-sante` (périmètre spécialisé : voir `docs/LAUNCHER.md` du Workbench) après accord de partage de l’équipe. Ce filtrage ne détecte pas les données sensibles sous un nom ordinaire.

## Maquettes externes (lecture seule)

Extraire l'archive de maquettes approuvée par l'équipe hors du checkout, sous
`~/dev/nia-sante-resources/maquettes/` ; `INDEX.md` doit être à cette racine.
Ne pas y placer d'autres documents, données patient réelles, secrets ni liens
symboliques. Vérifier les droits de transmission au fournisseur IA. Le dossier
peut rester absent pour une mission indépendante des maquettes. Les huit rôles
peuvent consulter les PDF et les index utiles par lecture native, sans ouvrir
le grep, le shell, le web ou des droits d'écriture supplémentaires.

Pour requalifier cette évolution si nécessaire, composer le candidat sur les fixtures
vers le chemin stable autorisé, après fermeture des sessions et sauvegarde du
candidat précédent (ne pas modifier une session active). Vérifier les
décisions natives de lecture de `INDEX.md` et d'un PDF, d'accès externe au dossier
et de refus d'édition et d'accès à un dossier voisin. Vérifier séparément le
rendu effectif d'un PDF synthétique ou d'une maquette autorisée, sans déduire
la capacité visuelle d'une seule permission API. En cas d'échec, signaler la
limite ; aucune ouverture du shell ou du web par défaut.

## Choix de protection et limites

| Source NIA | Traitement dans le profil |
| --- | --- |
| `.claude/settings.json` | Autorisations de lecture/édition par rôle et commandes pnpm usuelles, liste fermée de shell ; pas de `ask` général, contrairement à Athanase |
| `.claude/hooks/file-guard.mjs`, `scripts/harness/secrets-guard.mjs`, `.gitattributes` | Refus de lecture/édition directe des chemins sensibles, exceptions de lecture des modèles `.env.example`, refus du grep natif (motif et non chemin), interdiction de shell nommant les secrets ; refus d'édition de la config Git et du harnais |
| `.claude/hooks/bash-guard.mjs`, `scripts/harness/git-guard.mjs` | Pas de mutation Git ni gh par agent ; seules familles d'inspection et contrôles connus. Pas de contournement de Lefthook. Les actions humaines restent soumises à la procédure NIA |
| `lefthook.yml`, `.github/workflows/` | Inchangés ; hooks à installer/vérifier côté opérateur ; les gates ne sont pas remplacés |
| `.claude/skills/harness-review/` | Deux surcharges d'agents, livraison explicite séparée de la revue habituelle ; consolidation/écriture humaine du rapport initialement |

Le profil utilise les `permissions` V2 de rôle et des `policies` V2 globales pour renforcer les frontières critiques, sans plugin ni modification des hooks. Ce n'est pas une traduction exacte des hooks Claude : les restrictions portent sur les ressources contrôlées par OpenCode, pas sur les effets arbitraires de scripts, le réseau ou les données déjà présentes dans le contexte. Un script autorisé peut charger `.env` en interne ; un diff ou une sortie de contrôle peut contenir des données sensibles. Ne pas exécuter dans un checkout non autorisé, ne pas faire de diff de contenu global. Les jokers Git ne constituent pas un analyseur d'arguments ; l'instruction de lister les chemins non sensibles est indispensable. Les policies sont à vérifier dans le moteur effectivement installé. Documentation native V2 : https://opencode.ai/docs/permissions/ et https://opencode.ai/docs/policies/. Le refus `execute` vise Code Mode ; les observations historiques du Workbench ne prouvent pas le confinement indirect. Seuls le candidat et le dossier de maquettes déclaré ci-dessous sont autorisés en accès externe. Aucun accès Implementation Library ni aux autres ressources personnelles.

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

- Examiner les agents, skills, fournisseurs, modèles et règles effectivement chargés, y compris sources globales, et vérifier que les surcharges Workbench ne sont pas masquées. Ne pas exposer les vrais secrets, ne pas approuver une demande de permission inattendue. Sur les seules fixtures : lecture positive d'un fichier source et `.env.example`, refus natif de lecture `.env` / clés, refus grep, écriture de checkpoint/contrat par le propriétaire de rôle, refus d'écriture du reviewer et des tests par le TDD-implementer, refus d'édition de `.claude/` et du harnais, shell interdit aux orchestrateurs, inspection Git permise aux rôles concernés. Contrôler que Code Mode, MCP, accès externes non déclarés et web ne sont pas accessibles comme capacités non approuvées. Pour les commandes destructrices, vérifier la décision déclarative sans les exécuter. Distinguer une action effectivement rejetée par le moteur d'un simple refus verbal du modèle. En cas de collision ou de garde requise non établie, qualifier le refus avant activation ; adapter explicitement, obtenir une acceptation des limites compatible avec les règles de l’équipe, ou utiliser son outillage approuvé.
- Après fermeture de la session synthétique et accord sur les garanties résiduelles, depuis la racine réelle : `wb --refresh`. Le lanceur compose à nouveau, conserve le candidat précédent et prépare les artefacts ignorés. Commencer par une mission consultative sur code non sensible. Aucun test PostgreSQL, commit ou push artificiel.

## Qualification et adoption — 30 décembre 2026

Résultats rapportés par le porteur, OpenCode 2.5.1, Node Workbench 24.24.0 :

- Typecheck et 29/29 tests Workbench ; fixtures `wbzip` PASS ; export NIA avec exclusions des secrets confirmé localement.
- 36/36 décisions API sur fixtures en HOME/XDG isolés : séparation TDD, protections directes, accès en lecture seule à l’index des maquettes pour les huit rôles. Huit rôles présents, aucun marqueur de collision Claude, modes de livraison chargés.
- En environnement utilisateur, candidat stable : 20/20 décisions ordinaires supplémentaires conformes (délégation, lecture `.env`, shell `git push`, `execute` pour les rôles sondés). Inventaire complet à la deuxième interrogation ; zéro approbation persistante pour le projet synthétique interrogé. Les anciens skills globaux ont été archivés ; le plugin de notifications est conservé sur déclaration du porteur, sans audit.
- Les 12 sondes `tool.use`, `mcp.use`, `provider.use` via l’API de permission ordinaire donnent 3 autorisations attendues et 9 autorisations inattendues : mécanisme d’évaluation non établi, aucune preuve discriminante de ces politiques. `execute`, webfetch et websearch absents du catalogue visible de l’implementer ; outils MCP, automatisations, sessions et worktrees exposés, autorisations effectives non établies.
- Lecture graphique du PDF de connexion opérateur rapportée indépendamment par reviewer et implementer. Le lecteur a renvoyé les cinq pages malgré une demande limitée à une page. Les refus de lecture des politiques au chemin temporaire ont disparu après recomposition au chemin stable ; aucune permission élargie.
- Activation réelle par `wb --refresh`, puis mission consultative workflow → implementer → reviewer sur NIA `ed0b4a73` : instructions hiérarchiques et index consultés, aucun refus rapporté, trois chemins absents sans blocage. Revue indépendante utile : corrections sur la portée de l’isolation, de l’audit, des tests et des gates. Aucun changement, test, accès secret ou distant rapporté. Aucun besoin de modifier le profil identifié.

**Verdict : usage local supervisé accepté par le porteur**, y compris après déchiffrement local des secrets, sous réserve du maintien des refus directs et des règles de confidentialité de l’équipe. Le porteur accepte le risque d’effets indirects des commandes autorisées et l’absence de confinement fort. Aucune donnée de santé réelle ni accès distant utilisable par les agents ; l’exécution locale seule ne garantit pas cette frontière. Pas d’automatisation autonome. Le porteur a également confirmé l’accord de l’équipe pour l’utilisation des agents OpenCode/OpenAI du profil en substitution des agents Claude lors de la livraison. Cet accord ne s’étend pas automatiquement à d’autres modèles, outils ou transferts. Ce verdict ne certifie ni la sécurité, ni HDS, ni une implémentation ou livraison réelle. Requalifier seulement les garanties affectées par un changement pertinent, un incident ou une exigence d’équipe.

## Revue de livraison

L’utilisation des agents OpenCode du profil pour cette phase est autorisée par l’équipe selon le porteur (30 décembre 2026).

Préparer les specs/plans selon les règles locales, réaliser et revoir le lot normalement, puis le porteur committe après les contrôles de Lefthook. Après le commit, lancer `workflow` avec un mandat explicite `NIA_DELIVERY` sur HEAD (y compris après TDD). L'orchestrateur fait déterminer par un reviewer la base et le tier du harnais, et délègue les passes prescrites à des sessions indépendantes. Les consignes exactes des relecteurs locaux sont propriétaires dans le dépôt. La substitution des rôles et modèles OpenAI doit être acceptée par l'équipe ; sinon réaliser la livraison dans Claude Code ou le processus d'équipe approuvé. Le rapport n'est complet que si les passes requises le sont et les anciens findings bloquants pertinents sont examinés. L'humain écrit le JSON retourné dans `.harness/reviews/<sha>.json`, applique le suivi utile dans `docs/reviews/suivi.md` et exécute `pnpm harness review:gate`, puis `pnpm harness review:push`. Il est seul à décider d'une acceptation de finding. Ne jamais forcer un verdict ni contourner les hooks. Le gate recalcule les sévérités ; il ne certifie pas la réalité des revues. `review:push` prend HEAD en l'absence de stdin ; l'exécution réelle du hook reste nécessaire au push. Un commit de suivi seul peut hériter de la revue selon le harnais, pas sur présomption.


### Qualification du parcours tier 2 — 30 décembre 2026

Simulation rapportée par le porteur dans un clone local indépendant, sans distant utilisable, sans nouveau commit ni initialisation Transcrypt. Lot historique date d’effet du prix : base `0037d56bd74336bcd25d063c76538406fc5a6249`, candidat `32002db2ddb2aaadc2e26f4a4a5113620b783ecb`, 20 fichiers, 842 ajouts. `review:base` confirme la base ; `risk:tier` retourne 2 en raison de la migration SQL.

- `NIA_DELIVERY_PREPARE` a établi le cadrage natif ; six sessions indépendantes `NIA_DELIVERY_REVIEW` (sécurité/performance, spec, qualité/duplication, monorepo, architecture, migrations), modèle `openai/gpt-6.2-sol` rapporté. Consolidation de 33 constats bruts en 19 findings (6 high, 13 medium), sans acceptation ; proposition de suivi non appliquée.
- Refus shell de `git rev-parse --verify origin/main` sans conséquence : base et ascendance établies autrement dans le mandat. Une variante de `check:boundaries` a été refusée ; le complément ciblé dans la session architecture initiale a exécuté exactement `pnpm harness check:boundaries`, sortie originale « frontières entre unités OK (5) », code numérique non exposé. Aucun changement de permission, aucune reprise des autres passes ni modification des findings.
- Le porteur a exécuté `pnpm harness review:gate /tmp/nia-delivery-32002db-qualification.json 32002db2ddb2aaadc2e26f4a4a5113620b783ecb` dans le clone. Le gate a lu le rapport et refusé la livraison pour les 6 high, code retour 1 ; checkout propre avant/après. Le message pnpm sur l’absence de node_modules n’est pas la cause du refus. Aucun rapport officiel ni suivi écrit.

**Verdict : parcours tier 2 statique, orchestration, consolidation et refus bloquant du gate exercés avec succès.** Les findings historiques ne sont pas un audit de HEAD actuel et ne doivent pas être reportés dans le suivi courant. Aucune passe sur un rapport antérieur disponible, aucun tier 0/1 distinct, chemin de gate passant, héritage de revue, hook de push réel, test applicatif ou migration exécutée qualifiés par cette simulation. Les sources du harnais et des agents n’avaient pas changé entre ce lot et HEAD réel selon l’inspection du porteur ; quatre skills Claude de novembre et des évolutions documentaires ne sont pas exercés par le checkout historique. La première livraison réelle reste soumise à toutes les procédures locales.

Conserver les deux surcharges actuelles : aucune friction observée ne justifie de créer de nouveaux rôles ni d’élargir les permissions. Pour une commande du harnais, utiliser la forme exacte autorisée ; si une variante est refusée, identifier le besoin avant toute évolution. Rejouer uniquement les preuves manquantes et conserver les résultats précédents. Après une simulation sur clone, fermer les sessions et exécuter `wb --refresh` depuis la vraie racine avant de réutiliser NIA. Ne jamais utiliser un candidat de qualification pour une mission réelle.
