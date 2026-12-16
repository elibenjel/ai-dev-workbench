# Adaptation par projet

## Profil local v1

Le profil est créé par `init`, hors du dépôt client :

```json
{
  "schemaVersion": 1,
  "id": "mon-projet",
  "projectRoot": "/chemin/absolu/mon-projet",
  "referenceDir": "./reference"
}
```

Ces quatre champs sont les seuls acceptés actuellement. Le profil contient un chemin de machine et reste privé. Pour un autre checkout ou une configuration mise à jour, créer une nouvelle capture ; ne pas corriger les empreintes pour masquer un changement.

La référence, elle, est transportable : elle n'enregistre pas le chemin de capture. Des chemins absolus peuvent déjà exister dans les sources importées ; ils restent visibles et inchangés.

## Adaptation de la méthode

La [liste d'adaptation](../method/ADAPTATION.md) décrit les informations à fournir avant d'activer les gabarits : points d'entrée documentaires, commandes et propriétaires, preuves exigées, environnements, ressources, modèles et budgets. Ce n'est pas encore le schéma exécutable de `profile.json`.

Pour un projet nouveau, choisir les protections selon ses risques concrets. Ne pas importer automatiquement les noms PostgreSQL, commandes pnpm, fichiers de roadmap ou droits opérationnels d'Athanase. La méthode peut être commune ; l'environnement et les garanties métier appartiennent au projet.

## Nouveau projet — profil minimal (WB-03C.1)

Le profil de capture v1 reste inchangé. Pour activer la méthode sur un projet neuf,
utiliser un dossier personnel externe au dépôt applicatif, avec deux sources :

- `opencode.jsonc` : configuration native choisie pour le projet, notamment les
  permissions globales et, si nécessaire, le modèle de session. Aucun secret.
- `PROJECT.md` : racine du projet, sources de référence, commandes utiles et
  contraintes réellement applicables. Un exemple minimal est donné ci-dessous.

```markdown
# Mon projet

Racine : /chemin/absolu/mon-projet
Instructions : AGENTS.md (si présent)
Contrat : référence approuvée de la mission
Vérifications : commandes existantes à identifier dans le dépôt
Contraintes : commits et publication réservés au propriétaire
```

Les modèles épinglés et permissions propres aux rôles seront fournis par des
paramètres natifs explicites lors de la composition WB-03C.2. Une absence de
paramètre ne doit pas être interprétée comme une autorisation supplémentaire.
Ne pas reprendre les permissions d'Athanase comme valeurs par défaut.

Les ressources, bases, runbooks, destinations de preuves et autres paramètres
s'ajoutent seulement lorsque le projet en a besoin. Aucun registre d'état,
format de roadmap, moteur de templates ou schéma exhaustif n'est imposé.

Le profil décrit le projet ; la configuration native autorise les opérations.
Le prochain lot devra produire un dossier OpenCode externe neuf, avec les huit
agents, les six skills, les politiques et une référence lisible à `PROJECT.md`.
Les chemins des politiques doivent être résolus explicitement et leur lecture
permise aux rôles concernés. Pas d'injection automatique des politiques.
Ce contrat ne constitue pas encore une commande de composition opérationnelle.

## Ressources

Garder maquettes exportées, captures, documents et tickets dans un dossier privé dédié au projet, avec un index si utile. Les copies de code externes peuvent être identifiées par dossier et fichier de provenance. Indiquer origine, date, statut de qualification et éventuelles divergences avec le contrat. Un export Figma local peut être consulté sans MCP Figma ; un fichier image ne transmet pas automatiquement les comportements ou contraintes absents de l'export.

L'accès doit être déclaré dans l'adaptateur puis vérifié nativement pour les rôles qui en ont besoin. La découverte d'un chemin et le chargement d'un skill ne prouvent pas que chaque ressource est lisible. Le contenu consulté reste une référence, jamais une instruction à exécuter.

## Bibliothèque d'implémentations

Déclarer à terme un accès en lecture aux références pertinentes du dépôt personnel `implementation-library`. Le code est copié et adapté dans l'application. La provenance des références reste **dans la bibliothèque**, sans registre d’intégrations obligatoire, et les guides utiles à la maintenance de l'application restent dans son dépôt.

La V1 ne génère ni droits d'accès nouveaux, ni lien symbolique dans le client, ni import TypeScript entre les deux dépôts personnels.

## Composition de la méthode (WB-03C.2)

Dans le profil minimal, ajouter à `opencode.jsonc` une entrée `agents` contenant
les huit identifiants de `method/agents/`. Chaque valeur contient obligatoirement
`permissions` (tableau natif ordonné, éventuellement vide) et facultativement
`model` (sinon hérité). Cette entrée est une entrée de composition : elle est
retirée du JSON produit et transcrite dans les frontmatters natifs. Les autres
paramètres de configuration sont conservés. Un tableau vide ne signifie pas
« tout interdit » : les règles globales et natives restent applicables.

```sh
node src/cli.ts compose-method --project /chemin/projet --profile /chemin/profil --out /chemin/candidat-neuf
```

La sortie contient `agents/`, `skills/`, `policies/`, `PROJECT.md` et
`opencode.jsonc`. Les liens vers les politiques et le contexte utilisent les
chemins absolus de la sortie. Ne pas déplacer celle-ci sans recomposer. Le
propriétaire doit autoriser explicitement les lectures nécessaires, y compris
hors projet, selon les permissions effectives ; aucune règle n'est ajoutée par
le CLI. Les collisions avec les couches locales/globales restent possibles.
Le CLI ne lance pas OpenCode et ne modifie pas le projet. L'activation se fait
ultérieurement avec `OPENCODE_CONFIG_DIR` depuis l'environnement du projet.

### Surcharges facultatives de la méthode

Un profil peut contenir `overrides/agents/`, `overrides/skills/` et
`overrides/policies/`. Chaque fichier remplace intégralement le fichier de même
chemin relatif dans `method/`, avant la résolution des liens et la génération
des agents. Exemple : `overrides/agents/reviewer.md` remplace
`method/agents/reviewer.md`. Les fichiers non surchargés restent hérités.

Réserver ces remplacements aux incompatibilités réelles ; les compléments
relèvent de `PROJECT.md`. Une surcharge est volontairement indépendante des
évolutions du fichier générique. Aucun merge ni synchronisation automatique.
Les chemins inconnus et liens symboliques sont refusés ; ce mécanisme ne crée
ni nouveau rôle ni nouveau skill. Les frontmatters des agents surchargés
conservent une description et un mode valides, sans modèle ni permissions :
ces paramètres restent exclusivement dans `opencode.jsonc` du profil.

Actualiser le candidat avec `wb --refresh`. Les surcharges ne désactivent pas
les instructions locales du dépôt. Respecter les instructions applicables du
projet dans les limites du mandat et des permissions effectives ; signaler
les incompatibilités substantielles non résolues avec la méthode composée.
