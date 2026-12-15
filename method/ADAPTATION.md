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
| Ressources | Répertoire ou références explicitement autorisés en lecture, index si utile, statut et provenance des documents |
| Artefacts privés | Emplacements et propriétaires du contrat versionné, du checkpoint et des preuves originales |
| Tests | Niveaux de preuve requis, suites existantes, frontières du harnais, horloges et fuseaux contractuels |
| Logs | Environnements vérifiés, activation du debug, destinations autorisées, accès, rétention et politique des données incidentes |
| Livraison | Gates applicables, conventions de commit, opérateur responsable et actions humaines de publication |

Ne pas inventer une cible, un chemin, un modèle, une commande ou une permission manquants. Leur absence bloque uniquement l'action qui en dépend. Un projet sans base de données n'a pas à ajouter une politique PostgreSQL ; un projet avec persistance doit déclarer sa procédure réelle avant toute opération concernée.

## Composition et autorité

La configuration exécutable demeure la source des permissions effectives. Une description de commande dans le profil ou le présent document ne l'autorise pas. Conserver l'ordre des règles, les exceptions et les contraintes de rôle tant qu'une modification n'a pas été explicitement qualifiée. Vérifier la configuration réellement chargée avant de revendiquer une équivalence native.

Les modèles sont une préférence d'exécution du profil, jamais une source d'autorité. Si le modèle requis pour un rôle est indisponible, signaler la tâche en attente ; ne pas le remplacer silencieusement. La qualification des modèles déclarés et celle du routage effectivement servi sont distinctes.

Les chemins privés locaux ne deviennent pas des exigences du dépôt partagé. Un chemin de ressources ne donne aucun accès à son parent, à ses voisins ou à une destination liée. Une entrée d'index n'est pas une approbation produit ; le profil doit permettre d'identifier le statut réel de la ressource.

## Adaptations qui restent spécifiques

Conserver hors de la méthode générique les noms de packages, technologies imposées par l'application, commandes de runner, identités de base, ports, comptes, conventions métier, taxonomies, délais de rétention, chemins opérateur et pins de modèles. Le choix d'une destination de logs ne transfère pas automatiquement les autorisations de conservation de données personnelles d'un autre projet.

Les exceptions de mission restent rattachées au mandat concerné. Elles ne deviennent pas des permissions permanentes par copie. Une migration du setup conserve la configuration précédente, les artefacts indispensables et une marche arrière vérifiable ; elle ne déplace ni n'efface les preuves originales par défaut.
