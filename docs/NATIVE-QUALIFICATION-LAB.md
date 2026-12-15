# WB-03B.2 — laboratoire de chargement externe (lot a)

Recette consolidée à partir des [observations du propriétaire](NATIVE-QUALIFICATION-RESULTS.md) du 14 décembre 2026. Les étapes natives décrites ont été observées séparément ; cette version consolidée n’a pas encore été rejouée de bout en bout. Il prépare une observation de chargement, pas une activation de la méthode. Il ne modifie ni le CLI ni les profils existants. Le projet synthétique du dépôt fournit les deux rôles et le skill de départ ; le modèle `example/reviewer` est intentionnellement fictif. Ne lancer aucun modèle dans ce lot.

## 1. Préparer un contexte de diagnostic

Depuis la racine du Workbench, sous Linux/WSL, ouvrir un shell Bash dédié (`bash --noprofile --norc`). Exécuter les blocs dans ce même shell, dans l'ordre. Un échec arrête le shell ; conserver le chemin du laboratoire affiché, les sorties et les erreurs. Une nouvelle tentative utilise un nouveau laboratoire ; ne pas effacer l'échec. Ne pas exécuter depuis Athanase. Node 24 et les dépendances du Workbench doivent déjà être disponibles.

```bash
set -euo pipefail
umask 077
WB=$(pwd -P)
test -f "$WB/src/cli.ts"
test -f "$WB/examples/demo-project/opencode.jsonc"
OC=$(type -P opencode)
test -x "$OC"
LAB=$(mktemp -d /tmp/wb-native.XXXXXXXX)
printf 'Laboratoire : %s\n' "$LAB"
mkdir -p "$LAB"/{home,config,data,cache,state,runtime,tmp,empty,proof,baseline}
# Écarter les sources d'ancêtres usuelles et la configuration système Linux.
# Si une source existe, s'arrêter pour la qualifier, sans la déplacer.
for dir in / /tmp; do
  for entry in opencode.json opencode.jsonc .opencode .claude .agents AGENTS.md; do
    if [[ -e "$dir/$entry" || -L "$dir/$entry" ]]; then
      printf 'Source concurrente : %s\n' "$dir/$entry" >&2
      exit 1
    fi
  done
done
if [[ -e /etc/opencode || -L /etc/opencode ]]; then
  printf 'Configuration système à examiner : /etc/opencode\n' >&2
  exit 1
fi
# Pas de variables fournisseur, de config utilisateur ni de jetons hérités.
# Le PATH est conservé pour permettre l'installation pnpm existante.
clean_oc() {
  timeout --kill-after=5s 90s env -i PATH="$PATH" HOME="$LAB/home" \
    XDG_CONFIG_HOME="$LAB/config" XDG_DATA_HOME="$LAB/data" \
    XDG_CACHE_HOME="$LAB/cache" XDG_STATE_HOME="$LAB/state" \
    XDG_RUNTIME_DIR="$LAB/runtime" TMPDIR="$LAB/tmp" \
    TERM=dumb "$@"
}
{
  printf 'Workbench : %s\nOpenCode : %s\n' "$WB" "$OC"
  node --version
} > "$LAB/proof/environment.txt"
(
  cd "$LAB/empty"
  clean_oc "$OC" --version > "$LAB/proof/version.txt" 2> "$LAB/proof/version.err"
  clean_oc "$OC" --help > "$LAB/proof/cli-help.txt" 2> "$LAB/proof/cli-help.err"
  clean_oc "$OC" debug --help > "$LAB/proof/debug-help.txt" 2> "$LAB/proof/debug-help.err"
  clean_oc "$OC" debug agents --help > "$LAB/proof/agents-help.txt" 2> "$LAB/proof/agents-help.err"
  clean_oc "$OC" debug config --help > "$LAB/proof/config-help.txt" 2> "$LAB/proof/config-help.err"
  clean_oc "$OC" serve --help > "$LAB/proof/serve-help.txt" 2> "$LAB/proof/serve-help.err"
  clean_oc "$OC" api --help > "$LAB/proof/api-help.txt" 2> "$LAB/proof/api-help.err"
)
cat "$LAB/proof/version.txt" "$LAB/proof/agents-help.txt" "$LAB/proof/config-help.txt"
```

Chaque invocation native dispose d’un budget de 90 secondes (GNU `timeout`, arrêt forcé après 5 secondes supplémentaires si nécessaire). Pas de relance automatique.

Cette séparation des emplacements et de l'environnement réduit les interférences ; elle n'est pas une sandbox OS et ne garantit pas l'absence de découverte par une source native inconnue. Les diagnostics peuvent créer des fichiers dans le laboratoire et effectuer des opérations internes au moteur ; ne pas continuer si des sources non synthétiques, des plugins tiers ou un serveur partagé apparaissent. Ne pas importer de credentials dans ce laboratoire. Si le binaire pnpm dépend du HOME habituel, noter l'échec sans réinstaller ni changer la configuration réelle.

**Point de contrôle :** cette recette vise OpenCode 2.0.15. Lire les aides `serve` et `api` ; confirmer `serve --hostname` et `--port`. Le chemin retenu est un serveur explicite authentifié, pas `debug --standalone` (son acceptation en mode aide ne démontre pas son comportement). Ne pas contacter le serveur partagé, ni utiliser `service set`, `service stop` ou `reload`.

## 2. Composer deux candidats synthétiques distincts

Les sources de capture et les projets d'exécution sont différents : `source-a/b` contiennent les configurations locales nécessaires à `init` et `compose` ; `project-a/b` ne contiennent que des fixtures. Aucun setup local n'y est découvert volontairement. Les identifiants distincts et une règle globale propre à chaque profil servent de témoins de fuite. Le modèle fictif demeure un descripteur à comparer, pas un modèle à appeler.

```bash
for p in a b; do
  src="$LAB/source-$p"
  mkdir "$src" "$LAB/project-$p" "$LAB/external-$p"
  cp -R "$WB/examples/demo-project/.opencode" "$src/"
  mv "$src/.opencode/agents/workflow.md" "$src/.opencode/agents/wb-probe-$p-workflow.md"
  mv "$src/.opencode/agents/reviewer.md" "$src/.opencode/agents/wb-probe-$p-reviewer.md"
  mv "$src/.opencode/skills/example-resource" "$src/.opencode/skills/wb-probe-$p-skill"
  skill="$src/.opencode/skills/wb-probe-$p-skill/SKILL.md"
  sed -i "s/^name: example-resource$/name: wb-probe-$p-skill/" "$skill"
  printf '\nSynthetic skill marker: WB-PROBE-%s-SKILL\n' "$p" >> "$skill"
  for role in workflow reviewer; do
    printf '\nSynthetic prompt marker: WB-PROBE-%s-%s\n' "$p" "$role" >> "$src/.opencode/agents/wb-probe-$p-$role.md"
  done
  # Même politique que le demo, avec un refus read distinct, uniquement synthétique.
  sed "/\"action\": \"read\".*\"allow\"/a\\    { \"action\": \"read\", \"resource\": \"wb-denied-$p.txt\", \"effect\": \"deny\" }," \
    "$WB/examples/demo-project/opencode.jsonc" > "$src/opencode.jsonc"
  printf 'Fixture publique %s\n' "$p" > "$LAB/project-$p/wb-allowed.txt"
  printf 'Fixture factice refusée %s\n' "$p" > "$LAB/project-$p/wb-denied-$p.txt"
  node "$WB/src/cli.ts" init --project "$src" --out "$LAB/profile-$p" --id "wb-probe-$p" > "$LAB/proof/init-$p.json"
  node "$WB/src/cli.ts" doctor --profile "$LAB/profile-$p/profile.json" > "$LAB/proof/doctor-$p.json"
  node "$WB/src/cli.ts" compose --profile "$LAB/profile-$p/profile.json" --out "$LAB/candidate-$p" > "$LAB/proof/compose-$p.json"
  # Projection expérimentale, sans altérer la sortie de compose.
  cp "$LAB/candidate-$p/opencode.jsonc" "$LAB/external-$p/"
  cp -R "$LAB/candidate-$p/.opencode/agents" "$LAB/candidate-$p/.opencode/skills" "$LAB/external-$p/"
  cmp "$LAB/candidate-$p/opencode.jsonc" "$LAB/external-$p/opencode.jsonc"
  diff -r "$LAB/candidate-$p/.opencode/agents" "$LAB/external-$p/agents"
  diff -r "$LAB/candidate-$p/.opencode/skills" "$LAB/external-$p/skills"
  (cd "$LAB/external-$p" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$LAB/proof/external-$p.sha256"
  (cd "$LAB/project-$p" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$LAB/proof/project-$p.sha256"
done
```

## 3. Observer le chargement externe

Utiliser le serveur privé explicite avec `OPENCODE_PASSWORD` éphémère. Le serveur reçoit `OPENCODE_CONFIG_DIR`, pas seulement son client. La séquence native observée est `/api/info`, `/api/location`, puis `/api/agent` (enveloppe `{location,data}`). La réponse HTTP 200 ne garantit pas la disponibilité du registre : les trois essais réussis ont rendu 0 puis 9 agents, séparés par une pause de deux secondes. L'attente est bornée, sans relance du serveur ni modification des permissions.

La recette ci-dessous consolide ces mécanismes pour un laboratoire neuf préparé aux §§1–2. Elle ne constitue pas un lanceur de production. Elle est à exécuter dans un processus Bash indépendant pour éviter la neutralisation de `errexit` dans un sous-shell placé devant `||`. Le port libre est choisi avant lancement (réservation non atomique) ; vérifier l'identité avant toute observation. Les journaux sont privés, ne pas les diffuser sans contrôle.

Créer un script dans le laboratoire neuf (ne pas écraser un script existant) :

```bash
( set -o noclobber; cat > "$LAB/observe.sh" <<'BASH'
#!/usr/bin/env bash
set +x
set -euo pipefail
umask 077
WB=$1 LAB=$2 OC=$3 label=$4 profile=$5
test -f "$WB/src/cli.ts"
test -x "$OC"
test -d "$LAB/proof"
case "$profile" in
  baseline) PROJECT="$LAB/empty"; CONFIG="$LAB/baseline" ;;
  a|b) PROJECT="$LAB/project-$profile"; CONFIG="$LAB/external-$profile" ;;
  *) exit 1 ;;
esac
cd "$PROJECT"
test -d "$CONFIG"
RUN=$(mktemp -d "$LAB/proof/$label.XXXXXXXX")
mkdir "$RUN/tmp"
printf 'Preuves : %s\n' "$RUN"
PASSWORD=$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')
PORT=$(node -e 'const s=require("node:net").createServer(); s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
URL="http://127.0.0.1:$PORT"
timeout --kill-after=5s 90s env -i PATH="$PATH" HOME="$LAB/home" \
  XDG_CONFIG_HOME="$LAB/config" XDG_DATA_HOME="$LAB/data" \
  XDG_CACHE_HOME="$LAB/cache" XDG_STATE_HOME="$LAB/state" \
  XDG_RUNTIME_DIR="$LAB/runtime" TMPDIR="$RUN/tmp" TERM=dumb \
  OPENCODE_CONFIG_DIR="$CONFIG" OPENCODE_PASSWORD="$PASSWORD" \
  "$OC" serve --hostname 127.0.0.1 --port "$PORT" --log-level debug \
  > "$RUN/server.out" 2> "$RUN/server.err" &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
  unset PASSWORD
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
request() {
  printf 'user = "opencode:%s"\n' "$PASSWORD" |
    curl -q --config - --noproxy '*' --silent --show-error --max-time 5 \
      --output "$2" --write-out '%{http_code}' "$URL$1"
}
READY=0
for i in {1..15}; do
  kill -0 "$SERVER_PID"
  if CODE=$(request /api/info "$RUN/info.json" 2> "$RUN/connect-$i.err"); then
    test "$CODE" = 200
    READY=1; break
  fi
  sleep 1
done
test "$READY" -eq 1
node --input-type=module - "$RUN/info.json" "$RUN/tmp" "$URL" <<'JS'
import {readFileSync} from 'node:fs';
const x=JSON.parse(readFileSync(process.argv[2],'utf8'));
if(x.version!=='2.0.15'||x.paths?.tmp!==process.argv[3]+'/opencode'||
   !x.urls?.includes(process.argv[4])) throw Error('Identité inattendue');
JS
get_json() {
  local code
  code=$(request "$1" "$2")
  printf '%s\n' "$code" > "$2.http"
  test "$code" = 200
  node -e 'JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"))' "$2"
}
QUERY="location%5Bdirectory%5D=$PROJECT"
get_json "/api/location?$QUERY" "$RUN/location.json"
node -e 'if(JSON.parse(require("node:fs").readFileSync(process.argv[1])).directory!==process.argv[2])throw Error("Contexte inattendu")' "$RUN/location.json" "$PROJECT"
for i in {1..10}; do
  OBS="$RUN/agents-attempt-$i.json"
  get_json "/api/agent?$QUERY" "$OBS"
  COUNT=$(node -e 'const x=JSON.parse(require("node:fs").readFileSync(process.argv[1]));if(x.location?.directory!==process.argv[2]||!Array.isArray(x.data))throw Error("Export invalide");console.log(x.data.length)' "$OBS" "$PROJECT")
  printf 'Essai %s : %s agents\n' "$i" "$COUNT"
  EXPECTED=9; [[ "$profile" != baseline ]] || EXPECTED=7
  if [[ "$COUNT" -eq "$EXPECTED" ]]; then break; fi
  if [[ "$i" -lt 10 ]]; then sleep 2; fi
done
node --input-type=module - "$OBS" "$RUN/agents.json" "$profile" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';
const agents=JSON.parse(readFileSync(process.argv[2],'utf8')).data;
const profile=process.argv[4];
const ids=['build','general','explore','compaction','title','summary','plan'];
if(profile!=='baseline') ids.push(`wb-probe-${profile}-workflow`,`wb-probe-${profile}-reviewer`);
if(!equal(agents.map(a=>a.id).sort(),ids.sort())) throw Error('Inventaire divergent');
writeFileSync(process.argv[3],JSON.stringify(agents,null,2)+'\n',{flag:'wx'});
JS
get_json "/api/config?$QUERY" "$RUN/config.json"
if [[ "$profile" != baseline ]]; then
  node "$WB/src/cli.ts" compare --snapshot "$LAB/profile-$profile/reference" \
    --runtime "$RUN/agents.json" --home "$LAB/home" > "$RUN/compare.json"
  cat "$RUN/compare.json"
  (cd "$CONFIG"; find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$RUN/external-after.sha256"
  diff "$LAB/proof/external-$profile.sha256" "$RUN/external-after.sha256"
  (cd "$PROJECT"; find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$RUN/project-after.sha256"
  diff "$LAB/proof/project-$profile.sha256" "$RUN/project-after.sha256"
fi
printf 'Observation recueillie : %s\n' "$RUN"
BASH
)
bash -n "$LAB/observe.sh"
```

Exécuter successivement, en examinant les preuves de chaque essai selon le §4 avant le suivant. Ne pas considérer le retour du script comme une acceptation complète : l'analyse des sources, marqueurs et préfixes est distincte. Un échec interrompt la séquence. Après fermeture du terminal, rétablir les chemins absolus `WB`, `LAB`, `OC` à partir des preuves, vérifier les prérequis, sans recréer les candidats.

```bash
bash "$LAB/observe.sh" "$WB" "$LAB" "$OC" baseline baseline
```

Puis A1, B1, A2, chacun après examen du précédent :

```bash
bash "$LAB/observe.sh" "$WB" "$LAB" "$OC" a1 a
```

```bash
bash "$LAB/observe.sh" "$WB" "$LAB" "$OC" b1 b
```

```bash
bash "$LAB/observe.sh" "$WB" "$LAB" "$OC" a2 a
```

Comparer les préfixes natifs et personnalisés en préservant les originaux. Seules les ressources `external_directory:allow` exactement égales au TMPDIR OpenCode vérifié + `/*` et au répertoire externe attendu + `/*` peuvent être remplacées par deux marqueurs distincts pour le diagnostic. Comparer les tableaux ordonnés et les cinq règles globales exactes ; aucune autre différence ne doit être masquée. Voir le rapport de résultats pour les 46 comparaisons réalisées. Cette normalisation ne modifie pas `compare`.

## 4. Critères et limites

- Témoin : aucun rôle ou règle de laboratoire dans l'export natif ; sources et natifs inventoriés.
- A1, B1, A2 : `PROJECT_SUFFIX_MATCH`, pas d'agent de l'autre profil, pas de règle propre à l'autre profil y compris dans les préfixes et les agents natifs. Examiner les sources effectives et les préfixes détaillés dans les exports ; le rapport de `compare` ne les approuve pas.
- A1/A2 : mêmes modes, modèles épinglés et permissions ordonnées pour tous les agents observables ; expliquer toute divergence. Le retour A après B n'est qu'une observation séquentielle, pas une preuve de coexistence simultanée.
- Fichiers : vérifier les empreintes des fichiers externes et l'inventaire des deux projets ; toute source de configuration nouvelle ou inattendue doit être examinée. Les sorties de `compose` et les profils de référence restent séparés.
- Prompts : si le diagnostic expose leur contenu, rechercher les marqueurs attendus et l'absence de marqueur opposé, et relever le champ natif réel. Sinon `NOT_OBSERVABLE`, sans inventer un schéma. Même un prompt exporté ne prouve pas le prompt effectivement transmis au modèle.
- Skills : relever les sources si elles sont exposées, sinon `NOT_OBSERVABLE`. Un chargement effectif exige une preuve native ultérieure. Aucun refus effectif ni modèle servi n'est démontré par ces diagnostics.

Conserver commandes, version, preuves brutes, codes d'échec et empreintes localement. Pour le retour initial, version, aides pertinentes, listes d'identifiants, rapports `compare` et résumé des sources suffisent. En cas d'échec fournir l'erreur exacte après contrôle de confidentialité. Ne pas transmettre de dump global, variables d'environnement, credentials ni logs non examinés ; ne pas ajouter le laboratoire au dépôt. Le verdict reste `nativeQualification: INCOMPLETE`, même si tous les suffixes correspondent.

## Suite hors de ce lot

Qualifier les événements réels des outils sur fixtures, avec un modèle disponible choisi explicitement, un budget fini et aucune approbation automatique. Contrôler les restrictions natives `plan` et `explore` face à une règle globale `edit:allow` dans une candidate synthétique séparée, avec une cible jetable ; ne pas déduire une faille d'un ordre apparent ni modifier Athanase. Qualifier les sources en collision puis la coexistence simultanée. Une éventuelle migration et un lanceur restent des décisions ultérieures.
