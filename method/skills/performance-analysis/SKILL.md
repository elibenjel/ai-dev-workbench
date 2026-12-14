---
name: performance-analysis
description: Examiner les coûts des parcours de données affectés, une lenteur signalée ou un risque de croissance concret, puis choisir une correction ou une preuve proportionnée.
---

# Analyser un coût concret

Appliquer le mandat et [les limites communes](../../policies/permissions.md). Les orchestrateurs délèguent l'inspection et l'exécution aux rôles habilités ; le skill n'accorde aucun accès à la base ni instrumentation supplémentaire.

## Décrire le parcours

Partir d'une action utilisateur ou d'un job complet. Identifier appels, projections chargées, populations qui font croître le travail et volumes connus ou hypothèses explicites. Une collection, une boucle ou un chargement complet d'un ensemble petit et borné ne constitue pas à lui seul un défaut.

Chercher les amplifications démontrables : mêmes acquisitions communes répétées, parcours de toutes les pages pour un compteur, projection enrichie inutile, calcul exhaustif avant pagination, jointure multipliant les populations, graphe reconstruit ou invalidations relançant un traitement large. La réutilisation d'une règle ne rend pas obligatoire sa projection la plus coûteuse.

## Arbitrer

- Corriger dans le lot un coût manifestement disproportionné ou une régression matérielle étayée par le mécanisme et l'usage plausible, ou par une mesure.
- Conserver sans dette une solution simple dont le coût est acceptable pour l'usage établi. Ne pas introduire cache, index, framework ou instrumentation durable pour un gain seulement théorique.
- Proposer un report si une amélioration utile coûte ou risque davantage que son bénéfice immédiat, en donnant compromis et signal de réexamen. Un finding bloquant ne devient pas une dette.

Préserver résultat, population autorisée, filtres, comparateur, fraîcheur, historique et frontières transactionnelles. Une simplification locale ne doit pas introduire un cache global ou une lecture incohérente pour réduire les appels.

## Choisir la preuve

Une inspection peut suffire sans risque matériel. Mesurer lorsqu'une lenteur est signalée, qu'un objectif chiffré le demande ou qu'une incertitude concrète empêche l'arbitrage. Pour une suppression démontrée de travail évitable, observer cette propriété à la couche pertinente peut suffire sans latence STAGING ni benchmark général.

Conserver des attentes métier indépendantes. Faire varier la dimension causale sur des tailles raisonnables ; deux tailles illustrent une croissance observée, sans prouver une complexité universelle. Préférer une propriété durable de non-répétition à un quota arbitraire d'appels internes.

Nommer exactement la couche observée : pages/HTTP, acquisitions ORM, requêtes SQL réelles, volumes transférés, plan ou durée. Un double ORM n'est pas un compteur SQL ; l'absence de couverture inutile peut demander une observation distincte du seul nombre d'acquisitions. Un check global vert ne mesure pas une latence.

Un avant/après annoncé conserve scénarios comparables, base, auteurs et originaux. Les durées sont indicatives sans budget contractuel ; aucun seuil universel, plan exact ou type de jointure par défaut. Aucun RED métier artificiel ou nouvelle campagne de base systématique pour une optimisation à comportement inchangé ; les gates existants restent applicables.

Intégrer conclusions et limites au relais et à la revue du lot, sans rapport parallèle. Les tests et observations TDD restent au writer ; les exécutions réelles au rôle habilité.
