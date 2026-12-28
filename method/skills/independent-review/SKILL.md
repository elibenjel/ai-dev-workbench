---
name: independent-review
description: Examiner un candidat en FULL ou FOLLOW_UP, qualifier ses garanties et findings, puis proposer un plan de commit exclusivement humain lorsqu'il est sûr.
---

# Revue indépendante

Le reviewer applique son rôle, le contrat exact, [workflow](../../policies/workflow.md) et [permissions](../../policies/permissions.md). Le skill ne lui donne ni écriture, délégation ou exécution nouvelle. Un échec de chargement n'est pas une revue terminée. L'orchestrateur n'a pas à le charger seulement pour transmettre un verdict.

## Examiner le candidat

Vérifier base, diff et nouveaux fichiers utiles. En `FULL`, couvrir le lot approuvé et ses invariants voisins ; en `FOLLOW_UP`, couvrir findings ouverts, réparations et effets directs. Rouvrir une zone déjà examinée seulement sur élément concret. Une interruption garde le mode initial et n'a pas de verdict final.

Examiner les risques pertinents : comportement et régressions, autorisations, intégrité des données, transactions, évolution des interfaces, erreurs/état, fichiers générés, modifications étrangères et cohérence de la documentation touchée. Vérifier aussi la proportionnalité : duplication évitable d'une règle ou abstraction forcée malgré des droits, transactions ou cycles de vie distincts.

Selon le risque, structurer la revue par axes utiles : sécurité et performances ; conformité au contrat ; qualité, maintenabilité et valeur des tests ; architecture et frontières. Un axe n’impose ni un agent supplémentaire ni une passe distincte. Si le projet exige des axes, rôles ou rapports de livraison particuliers, suivre sa procédure dans les permissions effectives ; ne pas assimiler le verdict du candidat à une qualification d’un commit non examiné.

Charger `test-design` pour les tests affectés, `performance-analysis` pour un coût matériel et `technical-diagnosis` pour l'instrumentation. Les règles de migration du projet, protections des historiques et preuves finales restent applicables ; ne pas inventer une règle de fichier par correction ni une campagne supplémentaire par principe.

Vérifier ce que les preuves établissent réellement. Distinguer exécution personnelle, originaux inspectés et rapports attribués. Réutiliser une preuve encore valide avec sa base et ses limites ; rejouer les seuls contrôles invalidés ou nécessaires à une incertitude concrète, dans les outils autorisés.

## Défenses et valeur des preuves

Pour une défense introduite ou substantiellement modifiée, identifier le risque, la frontière et les autres producteurs ou chemins privilégiés. Une branche inaccessible par un parcours n'est pas une défense inutile ; une contrainte plus simple n'est préférable que si elle préserve les garanties. Ne pas lancer une refonte générale de sécurité hors lot.

Pour une preuve manquante proposée, nommer garantie non qualifiée, frontière atteignable et apport concret. Une combinaison de refus réel en amont, parcours autorisé et inspection interne peut suffire pour la même garantie, selon le contexte. Ne pas imposer de franchir artificiellement une protection ni de couvrir toutes les branches.

Examiner indépendamment toute alternative qualifiée par le designer : équivalence, niveau nécessaire, préconditions, limites et obligations encore actives. Une inspection ou simulation n'est pas un PASS runtime. Un RED valide non résolu ou une preuve expresse non satisfaite reste bloquant ; difficulté et absence de couverture ne se confondent pas.

## Findings et conclusion

Donner ID stable, gravité, source, impact, résultat attendu et preuve. En suivi, retourner `CLOSED`, `OPEN`, `INCONCLUSIVE` pour chaque finding, plus les régressions nouvelles dues à la réparation. Ne pas fermer sur déclaration du correcteur.

Utiliser les verdicts permanents du rôle : `PASS`, `CHANGES REQUESTED`, ou `CHANGES REQUESTED — REQUALIFICATION REQUIRED` avec décision précise. Ne pas transformer un défaut bloquant en dette. Une dette acceptable éventuelle reste une proposition séparée, avec justification et occasion de réexamen.

## Plan de commit humain

Après PASS seulement, inspecter l'état Git actuel avec les commandes permises : index, changements non indexés, nouveaux fichiers et conventions du projet. Le plan logique identifie les lots cohérents, fichiers/hunks établis, exclusions et messages proposés. Garder comportement et preuves ensemble ; ne pas découper automatiquement frontend/backend ou production/tests.

Fournir des commandes de staging/commit uniquement si l'index ne contient aucun travail étranger et si les fichiers candidats appartiennent entièrement aux lots proposés. Avec hunks mélangés, index étranger, état inconnu ou preuve insuffisante, fournir le plan logique **sans bloc exécutable**, même interactif. Ne pas inventer chemins ou découpages.

Un bloc sûr nomme explicitement les chemins, vérifie le diff indexé et utilise la convention de message constatée. Il est destiné à l'humain, jamais exécuté par le reviewer. L'orchestrateur peut le retransmettre fidèlement ; il ne fabrique pas une commande manquante.

L'acceptation, la consolidation d'état réservée au propriétaire, le commit et le déploiement restent séparés. Une mise à jour d'état non écrite par les agents n'est pas, seule, un finding ni un motif de refus technique.
