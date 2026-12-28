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
