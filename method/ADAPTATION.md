# Contrat d'adaptation à un projet

Ce document décrit les informations nécessaires à la méthode. Il ne définit pas un format exécutable et ne prétend pas que chaque élément dispose déjà d'un champ dans la CLI. Les schémas et commandes effectivement livrés sont décrits à la racine du Workbench.

## Informations à établir

| Sujet | Informations attendues |
| --- | --- |
| Identité | Identifiant stable du projet, racine locale vérifiée, base ou révision connue |
| Sources de référence | Instructions du dépôt, point d'entrée, architecture, spécifications approuvées, décisions et checkpoint si utile (aucun registre d’état obligatoire) |
| Responsabilités | Rôles actifs, modèles disponibles, propriétaires des sources protégées et des mises à jour d'état |
| Exécution | Commandes exactes de développement, vérification, génération et formatage, avec rôle habilité et effets |
| Données | Environnements persistants et jetables, runbooks, cibles et gardes vérifiables ; aucun secret dans le profil |
| Ressources | Répertoire ou références explicitement autorisés en lecture, index ou point d’entrée si utile, statut et provenance des documents ; bibliothèque de références facultative avec racine et point d’entrée autorisés |
| Artefacts privés | Emplacements et propriétaires du contrat versionné, du checkpoint et des preuves originales |
| Tests | Niveaux de preuve requis, suites existantes, frontières du harnais, horloges et fuseaux contractuels |
| Logs | Environnements vérifiés, activation du debug, destinations autorisées, accès, rétention et politique des données incidentes |
| Livraison | Gates applicables, conventions de commit, opérateur responsable et actions humaines de publication |

Ne pas inventer une cible, un chemin, un modèle, une commande ou une permission manquants. Leur absence bloque uniquement l'action qui en dépend. Un projet sans base de données n'a pas à ajouter une politique PostgreSQL ; un projet avec persistance doit déclarer sa procédure réelle avant toute opération concernée.

Pour un dépôt composé de plusieurs unités, identifier les instructions racine et locales, leurs frontières et, si utile, une carte tâche → sources. Privilégier des points d’entrée courts renvoyant aux sources propriétaires plutôt que répéter les règles. Respecter l’organisation existante ; ne créer de contexte local que si la taille ou les différences entre unités le justifient.

Identifier les contrôles de livraison existants (hooks locaux, CI, plans ou rapports requis, base exacte, responsable et conditions de réutilisation des preuves). Distinguer les protections propres à un outil de celles effectivement actives dans l’environnement choisi. Respecter ces contrôles sans les désactiver ; signaler toute incompatibilité et déterminer la procédure autorisée avant la livraison.

## Convention par défaut des artefacts privés

Pour un nouveau projet personnel, utiliser `.opencode/missions/` pour les mandats
fournis par le porteur et `.opencode/work/` pour les contrats versionnés,
checkpoints et preuves de travail. Le profil précise les noms et propriétaires
ainsi que les permissions nécessaires. Les mandats sont en lecture seule pour
les agents ; les écritures restent limitées aux responsabilités de chaque rôle.
Exclure les deux dossiers de Git et des exports ordinaires du code. Pour un
export indépendant de Git, prévoir les exclusions explicites correspondantes.
Ne pas y placer de secrets ni de configuration active. Les dossiers sont locaux
au projet, distincts du candidat externe ; un rafraîchissement ne les efface pas.
Un projet existant peut conserver une autre organisation déclarée dans son profil.
Aucun déplacement automatique des artefacts historiques ni obligation de créer
un mandat ou checkpoint pour chaque tâche.

## Composition et autorité

La configuration exécutable demeure la source des permissions effectives. Une description de commande dans le profil ou le présent document ne l'autorise pas. Conserver l'ordre des règles, les exceptions et les contraintes de rôle tant qu'une modification n'a pas été explicitement qualifiée. Vérifier la configuration réellement chargée avant de revendiquer une équivalence native.

Les modèles sont une préférence d'exécution du profil, jamais une source d'autorité. Si le modèle requis pour un rôle est indisponible, signaler la tâche en attente ; ne pas le remplacer silencieusement. La qualification des modèles déclarés et celle du routage effectivement servi sont distinctes.

Les chemins privés locaux ne deviennent pas des exigences du dépôt partagé. Un chemin de ressources ne donne aucun accès à son parent, à ses voisins ou à une destination liée. Une entrée d'index n'est pas une approbation produit ; le profil doit permettre d'identifier le statut réel de la ressource.

## Adaptations qui restent spécifiques

Conserver hors de la méthode générique les noms de packages, technologies imposées par l'application, commandes de runner, identités de base, ports, comptes, conventions métier, taxonomies, délais de rétention, chemins opérateur et pins de modèles. Le choix d'une destination de logs ne transfère pas automatiquement les autorisations de conservation de données personnelles d'un autre projet.

Les exceptions de mission restent rattachées au mandat concerné. Elles ne deviennent pas des permissions permanentes par copie. Une migration du setup conserve la configuration précédente, les artefacts indispensables et une marche arrière vérifiable ; elle ne déplace ni n'efface les preuves originales par défaut.
