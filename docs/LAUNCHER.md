# Lanceur quotidien

Sur la machine personnelle actuelle, installer le lien (sans écraser un fichier existant) :

```bash
mkdir -p "$HOME/.local/bin"
ln -s "$HOME/dev/ai-dev-workbench/bin/wb" "$HOME/.local/bin/wb"
hash -r
```

Depuis la racine Implementation Library, Athanase ou NIA Santé, `wb` réutilise le candidat existant ou
le compose s'il est absent. Après modification de la méthode ou du profil,
quitter OpenCode puis utiliser `wb --refresh`. L'ancien candidat est conservé
sous `previous.*` dans le dossier d'état ; le propriétaire peut supprimer ces
sauvegardes lorsqu'elles ne sont plus utiles. En cas d'échec de composition,
le lanceur restaure l'ancien candidat s'il existe et ne lance pas OpenCode.
Une première composition interrompue peut laisser un candidat partiel à examiner.

Le chemin stable est nécessaire aux permissions et liens absolus du profil.
Ne pas rafraîchir pendant une session lancée manuellement avec ce candidat.
Le verrou `flock` empêche deux invocations concurrentes de `wb`, pas les
lancements manuels. Le lanceur ne modifie pas les permissions du profil.

L'association est explicite. Node 24.24.0 installé par fnm
est utilisé uniquement pour la composition ; OpenCode 2.5.1 est lancé depuis
le projet avec son PATH inchangé et la variable OPENCODE_CONFIG_DIR limitée à
cette invocation. Les chemins sont ceux de la machine actuelle ; aucune
installation automatique. Les projets non associés continuent
à utiliser `opencode` normalement. Pour désinstaller, retirer uniquement le
lien personnel `~/.local/bin/wb` après avoir vérifié sa cible.

Pour les projets associés, le lanceur refuse les fichiers de configuration
et dossiers agents/skills locaux connus. Il ne vérifie pas le nom de branche et
ne neutralise pas les autres couches natives (globales ou administrateur).
Il prépare `.opencode/missions` et `.opencode/work` si absents, sans déplacer ni
effacer les artefacts existants ; les liens symboliques sur ces dossiers ou leur
parent sont refusés. Les candidats et verrous des projets sont indépendants.
Après migration d’Implementation Library, conserver `private/work` comme archive
locale si nécessaire et transférer manuellement les pièces utiles aux reprises,
sans écraser les fichiers existants ni perdre les références historiques.

NIA Santé conserve son setup `.claude/`, ses hooks Git et son harnais partagé.
Le lanceur exige les exclusions locales des artefacts privés avant lancement ;
consulter [la procédure du profil NIA Santé](../adapters/nia-sante/README.md)
pour les prérequis, la qualification et la revue de livraison distincte.

## Export ZIP personnel

`bin/wbzip` est indépendant de `wb`, de Node et d'OpenCode. Prérequis WSL :
Bash, Git, Info-ZIP (`zip`) et les utilitaires GNU usuels. Installation manuelle :

```bash
mkdir -p "$HOME/.local/bin"
ln -s "$HOME/dev/ai-dev-workbench/bin/wbzip" "$HOME/.local/bin/wbzip"
hash -r
```

Depuis un checkout Git (racine ou sous-dossier), `wbzip` exporte le contenu
actuel des fichiers suivis et non suivis non ignorés, à l'exception des fichiers
supprimés. `wbzip --committed` (alias `--commited`) exporte `HEAD` via `git archive`
et respecte ses attributs `export-ignore`/`export-subst`. Git ne retire pas les
fichiers déjà suivis parce qu'ils correspondent à un `.gitignore`. En mode
courant, les exclusions Git standard incluent `.git/info/exclude` et le fichier
global d'exclusion. Les deux modes excluent `.opencode/work/` et
`.opencode/missions/`, même si suivis par erreur. Hors checkout : aucune action.

Les sorties `/tmp/<nom-racine>.zip` et `/tmp/<nom-racine>-stable.zip` sont privées
(mode 600), remplacées uniquement après succès ; le chemin est affiché. Deux
checkouts de même nom partagent la destination. Ne pas exporter pendant une
modification concurrente du checkout. Le mode courant refuse les fichiers
spéciaux et les sous-modules présents ; les liens sont archivés comme liens,
pas leur cible, et un parent indirect est refusé. `git archive` ne descend pas
non plus dans les sous-modules. Aucun fichier n'est créé dans le dépôt.

Ce n'est pas un outil de classification ou d'anonymisation : des fichiers
suivis, non ignorés ou leurs noms peuvent rester confidentiels. Vérifier le
périmètre et les droits de partage avant transmission.

**NIA Santé** (`nia-sante`, nom de racine attendu) : les deux modes excluent
les fichiers portant un filtre Transcrypt `crypt` ou `crypt-*`, ainsi que les
chemins sensibles connus (`.env*` à toute profondeur sauf `.env.example`,
`infra/keys/`, `infra/terraform.tfvars`, tout `ssh_keys/`, `*.pem`). Les
exclusions de chemin couvrent aussi les secrets non suivis et les attributs
retirés par erreur. Les rapports `.harness/`, la configuration Claude locale
et ses worktrees sont également exclus, même s'ils sont suivis par erreur.
Les fichiers privés ne sont pas inclus même sous forme chiffrée. Les modèles
`.env.example` restent inclus sauf autre règle d'exclusion applicable.

Les attributs sont examinés sur HEAD pour le mode committé ; en mode courant,
union des attributs du checkout, de l'index et de HEAD (si présent). Un index
privé temporaire permet de consulter HEAD sans modifier l'index actif ni
checkout des secrets. Transcrypt n'a pas besoin d'être installé. Pour les
autres noms de dépôt, un filtre `crypt` ou `crypt-*` détecté provoque un refus
dans les deux modes. Ne pas renommer le checkout NIA pour exporter ; cette
spécialisation ne garantit ni l'absence de secrets sous des noms inattendus,
ni la confidentialité des fichiers ordinaires. Les attributs Git locaux
peuvent aussi modifier les décisions. Ne pas utiliser d'export en présence
de changements concurrents, ni contourner les règles de partage de l'équipe.
Aucune autorisation d'export n'est conférée aux agents. Athanase n'a pas
besoin d'un profil spécifique pour ses scripts ZIP connus.

Contrôle autonome sur dépôts synthétiques : `bash test/wbzip.test.sh` (requiert
également `unzip`). Aucun changement aux scripts ZIP des applications.
