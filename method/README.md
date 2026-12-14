# Méthode de développement

Cette couche contient les responsabilités des agents, les règles permanentes et les procédures chargées à la demande. Les commandes, chemins, modèles, ressources et permissions effectives appartiennent à l'adaptation du projet.

**Ces sources ne constituent pas une configuration OpenCode prête à activer.** Elles ne contiennent volontairement aucune permission ni sélection de modèle. Leur extraction et leur relecture ne prouvent ni leur chargement natif ni leur comportement en session. Le mode de capture/composition initial du Workbench conserve la configuration importée ; remplacer ses instructions par cette méthode générique nécessite une qualification distincte.

## Organisation

| Source | Responsabilité |
| --- | --- |
| [workflow](policies/workflow.md) | Mission, responsabilités, preuves, budgets et relais |
| [tests](policies/tests.md) | Contrat comportemental, gel, requalification et conventions de preuve |
| [logging](policies/logging.md) | Verbosité, confidentialité et conservation des diagnostics |
| [permissions](policies/permissions.md) | Limites d'autorité, refus et évolution du setup |
| `agents/` | Mandat permanent de chacun des huit rôles |
| `skills/` | Procédure détaillée déclenchée par l'activité réelle |
| [ADAPTATION.md](ADAPTATION.md) | Informations à fournir pour appliquer la méthode à un projet |

Les politiques `workflow` et `permissions`, le rôle courant et les instructions applicables du projet sont les sources d'entrée permanentes. Lire ensuite les seules sections nécessaires. Les skills complètent ces règles ; ils ne les remplacent pas et n'accordent aucun droit.

## Rôles conservés

| Rôle | Mode | Responsabilité |
| --- | --- | --- |
| `workflow` | `primary` | Orchestrer une réalisation hors TDD et sa revue |
| `tdd-workflow` | `primary` | Orchestrer le contrat, le writer, la réalisation et la revue TDD |
| `implementer` | `all` | Réaliser production, tests et documentation technique dans son mandat |
| `tdd-implementer` | `subagent` | Réaliser la production ; les tests restent au writer |
| `test-contract-designer` | `subagent` | Qualifier une ambiguïté ou une stratégie de preuve substantielle |
| `test-writer` | `subagent` | Écrire et maintenir les tests indépendants autorisés |
| `reviewer` | `all` | Examiner le candidat indépendamment, sans le corriger |
| `investigator` | `subagent` | Qualifier un obstacle technique précis en lecture seule |

Un mode décrit la disponibilité du rôle, pas ses droits. Les sous-agents d'exécution, de conception, de diagnostic et de revue ne délèguent pas eux-mêmes ; les orchestrateurs gardent la conduite de la mission.

## Chargement ciblé des skills

| Skill | Déclencheur |
| --- | --- |
| `project-resources` | Utiliser une maquette, capture, documentation externe ou un ticket |
| `technical-diagnosis` | Chercher une cause inconnue, instrumenter, consulter Investigator ou revoir l'instrumentation |
| `test-design` | Concevoir, maintenir ou revoir des tests ; qualifier leur stratégie ou leurs preuves |
| `performance-analysis` | Examiner un coût de parcours concret ou une lenteur signalée |
| `mission-resume` | Préparer ou reprendre une interruption effective de contexte ou d'exécution |
| `independent-review` | Réaliser une revue `FULL` ou `FOLLOW_UP` |

Chaque rôle concerné charge lui-même le skill nécessaire par la capacité native disponible. Un résumé du parent ne vaut pas chargement. En cas d'échec, rapporter le refus exact et suspendre seulement l'action qui en dépend. Exécuter un contrôle existant n'impose pas à lui seul un chargement de `test-design`.

## Une méthode personnelle, un projet autonome

Les règles partagées du projet, son comportement attendu et ses protections restent dans ses sources de référence. L'adaptation personnelle fournit leurs chemins ; elle ne leur substitue pas un contrat privé contradictoire. Le projet doit pouvoir être repris, construit, testé et exploité sans ce Workbench.

Ne pas recopier automatiquement le setup dans chaque dépôt. Garder les ressources, preuves privées et profils locaux dans les emplacements définis par l'adaptation. Les références d'implémentation se copient et s'adaptent dans le projet ; leur suivi de provenance personnel appartient à la bibliothèque d'implémentations.

Pour développer le Workbench lui-même, employer une politique stable déjà qualifiée. Une modification de sa méthode ou de ses permissions est un candidat distinct, jamais une manière de rendre possible l'opération actuellement refusée.
