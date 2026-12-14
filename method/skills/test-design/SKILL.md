---
name: test-design
description: Concevoir, maintenir ou revoir des tests discriminants ; qualifier stratégie de preuve, RED, supporting PASS et fixtures en préservant les gels actifs.
---

# Concevoir et maintenir les tests

Appliquer [la politique de tests](../../policies/tests.md), le contrat exact et les permissions du rôle. L'exécution ordinaire d'un contrôle existant n'impose pas ce skill. Orchestrateurs et reviewer le chargent lorsqu'ils qualifient effectivement stratégie, maintenance ou preuve ; aucun droit d'édition ou d'exécution n'en découle.

## Choisir une preuve qui tranche

1. Décrire le résultat observable et la régression concrète à détecter. Lire la couverture existante et réutiliser sa suite lorsque la responsabilité est commune.
2. Identifier acteur, ressource, capacités réelles, point d'entrée, état préalable et contrôles positifs indispensables. Une préparation invalide ne démontre ni refus métier ni isolement.
3. Choisir la couche qui établit la garantie et garder les preuves réellement complémentaires. Une vérification HTTP simulée n'établit pas persistance, rollback ou droits de la base réelle.
4. Définir un oracle indépendant du calcul de production. Préférer les cas cohérents et lisibles à un nombre arbitraire d'assertions, snapshots ou matrices répétées.
5. Qualifier l'apport de chaque test supplémentaire. Si une garantie est déjà suffisamment couverte, ne pas ajouter un cas uniquement pour augmenter la couverture.

Appliquer les conventions d'interface, de temps et de causalité de la politique. Une preuve de coût concret utilise aussi `performance-analysis` et reste attribuée à sa frontière d'observation.

## Vérifier l'atteignabilité

Avant un cas négatif substantiel, examiner la frontière runtime et les producteurs autorisés, y compris les points d'entrée directs et privilégiés. Un refus effectif en amont peut couvrir la même interdiction après inspection des chemins restants ; il ne prouve pas le déclenchement d'une défense aval ou une garantie différente.

Conserver les attaques et courses contrôlées utiles lorsqu'elles exercent une frontière réelle. Ne pas franchir artificiellement une ACL, désactiver une garde ou inventer une capacité de production pour atteindre un rejet interne. Une défense peut rester justifiée même si sa branche est inaccessible par un parcours donné.

Si une preuve est structurellement inaccessible ou disproportionnée, arrêter les essais sans information nouvelle et transmettre invariant, obstacle, frontière atteinte, preuves actuelles, alternative et manque résiduel. Suivre la requalification de la politique de tests pour toute alternative substantielle ; ne pas effacer un RED réel ou une obligation expresse.

## Préparer puis classer

Construire des fixtures minimales, synthétiques, possédées et indépendantes de l'ordre des tests. Elles peuvent préparer directement l'état d'un consommateur sans simuler l'opération ni ses protections. Conserver les preuves de provenance et du producteur à leur niveau.

Observer le résultat par le rôle habilité et distinguer RED comportemental, échec technique, bootstrap réellement attesté, `supporting PASS`, `DEFERRED` et `NOT WRITTEN`. Un cas vert ne qualifie que ses assertions atteintes. Ne jamais fabriquer une défaillance préalable.

Pour le rollback, vérifier une situation qui aurait pu laisser un état partiel, puis l'état durable après l'échec. Pour les droits ou l'isolation, employer l'identité runtime réelle et les contrôles autorisés utiles. Ne pas répéter des matrices sans nouvelle garantie.

## Entretenir sans affaiblir

Conserver attentes actives, préconditions essentielles, acteurs, droits, isolation, audit, transactions, déclencheur d'échec et fail-stop. Le writer garde les tests en TDD ; hors TDD l'implémenteur conserve son périmètre. Une réparation technique ordinaire n'appelle pas une nouvelle conception.

Qualifier `TEST_FIXTURE_REPAIR` ou `HISTORICAL_TEST_UPDATE` dans le relais normal. Nettoyer les données persistantes synthétiques possédées seulement après réussite des assertions. Préserver les résidus après échec et utiliser la reprise du runner par le rôle habilité ; ne pas transformer une restauration en effacement de preuve.

Examiner le diff sémantique et rejouer les contrôles affectés. Rapporter la correspondance invariant/cas, auteurs et limites ; ne pas créer un registre supplémentaire. Le reviewer apprécie indépendamment la valeur, les gels et les résultats effectivement atteints.
