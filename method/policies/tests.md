# Contrats et valeur des preuves

## Garanties observables

Tester une régression ou un risque concret insuffisamment couvert. Étendre les suites de fonctionnalité et fixtures existantes ; une migration, un fichier ou un incrément ne justifie pas automatiquement une nouvelle suite. Aucun quota de tests ou de couverture. Une garantie déjà suffisamment démontrée peut mener à `NO ADDITIONAL TEST`.

Choisir la couche qui prouve le risque : règles pures en unitaire ; validation et comportement HTTP/UI à leur frontière ; persistance, contraintes, transactions, concurrence et droits effectifs sur le système réel lorsque des doubles ne les prouvent pas. Les commandes et niveaux applicables sont ceux du projet. Conserver les preuves complémentaires sans recopier une matrice complète partout.

## Cycle TDD

Une spec approuvée suffisamment précise est un contrat utilisable. Le designer intervient pour une ambiguïté normative, un risque nouveau ou une stratégie de preuve substantielle ; le writer choisit noms, fichiers, helpers et assertions dans son périmètre.

Le writer indépendant prépare une tranche cohérente. Par défaut, l'implémenteur TDD observe le RED puis réalise et vérifie le GREEN dans la même délégation autorisée. Un comportement peut nécessiter plusieurs couches ensemble ; ne pas ajouter un RED par route, service, table ou droit nécessaire déjà approuvé. Un mandat explicitement limité à la vérification reste sans édition.

| Résultat | Qualification |
| --- | --- |
| Scénario valide échouant sur l'attendu comportemental approuvé | RED comportemental |
| Erreur de fixture, compilation, import, infrastructure ou garde | Échec technique, pas preuve métier |
| Interface réellement absente et prévue au contrat, absence et préconditions de contrôle établies | Bootstrap / RED-0 technique ; preuve comportementale ultérieure obligatoire |
| Cas indépendant déjà correct | `supporting PASS`, limité à ce cas |
| Cas non atteint après un arrêt | `DEFERRED`, aucune preuve d'exécution |
| Cas non écrit | `NOT WRITTEN` |

Le mandat d'une nouvelle capacité couvre son bootstrap nécessaire, sans approbation par interface. Ne pas créer de stub fautif, faux `501`, privilège manquant ou panne volontaire pour fabriquer RED. Une régression existante atteignable demande sa preuve discriminante. Une mission de couverture seule n'autorise pas une correction de production implicite.

## Gel et maintenance

Le gel protège attentes, acteurs, ressources et préconditions essentielles du RED actif, pas chaque ligne ni tous les tests historiques. En TDD, le writer seul possède tests, fixtures, helpers et formatage. L'implémenteur TDD ne les modifie jamais.

Une correction de préparation objectivement erronée se rapporte `TEST_FIXTURE_REPAIR`. Une attente historique remplacée par une règle déjà approuvée se rapporte `HISTORICAL_TEST_UPDATE`. Préserver les discriminants encore valables ; une empreinte modifiée n'établit pas à elle seule un affaiblissement, le diff sémantique fait foi. Les adaptations ordinaires conservant gel et niveau de preuve ne demandent pas de nouveau contrat.

Les fixtures synthétiques sont valides si elles préparent les préconditions nécessaires sans simuler la garantie testée. Un consommateur ne doit pas rejouer tout un parcours producteur pour obtenir des données déjà qualifiées ailleurs ; conserver les preuves du producteur, de provenance et de contraintes à leur niveau. Préserver identités, droits, isolation, audit, transactions, déclencheur d'échec, ordre utile et fail-stop.

Le cleanup de scénarios persistants reste **PASS-only**, limité aux données synthétiques possédées. Après FAIL, préserver originaux et résidus, puis employer uniquement la reprise documentée du runner par le rôle habilité. Ne pas changer l'ordre des tests, les garde-fous ou les seuils pour continuer. Le harnais partagé nécessite son propre mandat ; un hook local commun à plusieurs cas ne devient pas automatiquement ce harnais.

## Atteignabilité et requalification

Avant d'imposer un refus supplémentaire, identifier risque, acteur/capacités, point d'entrée réel, préconditions valides, preuve existante et apport attendu. Examiner les appels directs et producteurs privilégiés, pas uniquement l'interface graphique. Une protection amont peut qualifier la même interdiction ; elle ne prouve pas l'exécution d'une branche aval ni une autre garantie.

Les requêtes invalides, interceptions de données de test, pannes contrôlées et courses déterministes restent utiles pour une frontière réelle. Ne pas élargir les privilèges, désactiver une garde, fabriquer une capacité impossible ou ajouter un hook de production uniquement pour atteindre une branche. Une branche inaccessible ne prouve pas que sa défense est inutile.

Lorsqu'une technique requise est structurellement inaccessible ou disproportionnée, arrêter les tentatives sans observation nouvelle. Rapporter obstacle, frontière atteinte, invariant, preuves disponibles, stratégie alternative et écart restant. Distinguer une fixture réparable d'un vrai défaut ou d'une stratégie à revoir.

Pour un changement substantiel, le designer qualifie une alternative dans un supplément privé ciblé et versionné, relié au contrat et au checkpoint. Garder les originaux, garanties, préconditions indispensables, preuves non concernées et tout RED valide non corrigé. Si la même garantie reste suffisamment qualifiée au niveau requis, aucune nouvelle approbation humaine n'est nécessaire ; le reviewer évalue indépendamment l'équivalence dans la revue prévue.

Une réduction de garantie ou de niveau indispensable, une dérogation à une preuve expressément imposée par le porteur, un changement métier/sécurité ou un doute non résolu sur l'équivalence exige sa décision. L'implémenteur ne requalifie pas seul les attentes ; le reviewer ne réécrit pas le contrat. Aucun compteur, gel ou refus n'est levé ; les nouveaux textes de méthode ne réinterprètent pas rétroactivement un contrat actif.

Nommer séparément refus runtime effectif, parcours autorisé, inspection statique et cas non exécuté. Un test simulé n'est pas une preuve de droits réels. Une branche inspectée ne reçoit pas un PASS dynamique. L'absence de couverture d'une branche n'est pas en soi un manque matériel ; une garantie non qualifiée ou une obligation active non remplie en est un.

## Assertions d'interface

Privilégier rôle et nom accessibles pour les actions utilisateur. Les libellés contractuels demandent des attentes indépendantes ciblées ; les tests de règles portent sur résultats, codes, identités et effets, sans figer une phrase sans rapport avec leur objectif. Les diagnostics vérifient objet, problème, conséquence et correction utile, sans imposer toute la rédaction.

Partager les sélecteurs réellement communs sans remplacer systématiquement les requêtes accessibles par `data-testid`. Importer exclusivement le texte de production comme attendu ne prouve pas un contrat lexical. Ne pas réécrire les suites ni affaiblir un gel pour obtenir un résultat vert.

## Temps et causalité

Mesurer une durée avec une horloge monotone. Pour un ordre causal, observer transitions, identités, états durables et rattachements transactionnels ; une comparaison d'horodatages muraux distincts n'établit pas à elle seule la causalité. Utiliser des références civiles et fuseaux contrôlés pour les dates métier, sans dépendance au jour d'exécution.

Conserver les véritables garanties d'expiration, de lease et de sécurité sur l'horloge de production pertinente. Une horloge simulée ne prouve ni persistance ni droits réels. Qualifier une instabilité démontrée séparément ; l'absence de récidive ne la résout pas. Ne pas augmenter aveuglément une tolérance ou modifier des timestamps de production pour masquer le défaut.

## Vérification proportionnée

Pendant les changements, exécuter les contrôles ciblés invalidés. Générer les interfaces concernées avant leurs consommateurs. À la porte du lot, exécuter les contrôles transversaux et campagnes réellement requis. Une sélection PASS n'est pas un PASS global ; une preuve réutilisée garde auteur, base et limites.

Un contrôle supplémentaire doit trancher une incertitude concrète ou satisfaire un gate applicable. Le compte ORM ne prouve pas le nombre de requêtes SQL ; un check global ne mesure pas une latence. Appliquer `performance-analysis` aux coûts matériels. Conserver tous les FAIL utiles après les réparations.
