# Mission, responsabilités et preuves

## Sources et unité de travail

Conduire une capacité cohérente approuvée jusqu'à ses preuves et sa revue. Découper pour une dépendance réelle, un risque indépendant ou une décision manquante ; les étapes internes ne deviennent pas des missions et approbations supplémentaires.

Lire au départ les instructions applicables, le rôle et le contrat exact ; établir l'état utile depuis les sources actuelles et le checkpoint disponible. Aucun fichier CURRENT_STATE.md ni registre d'état équivalent n'est requis. Vérifier une fois la base utile, les modifications préexistantes, les nouveaux fichiers et les gels actifs. Un diff suivi vide ne prouve pas un checkout propre. En continuation, lire les deltas ; après interruption, appliquer `mission-resume`.

Respecter les instructions applicables du projet cible, dans les limites du mandat et des permissions effectives. Signaler toute incompatibilité substantielle non résolue avec la méthode composée.

Suivre le contexte hiérarchique lorsqu’il existe : règles transverses, instructions des unités concernées, puis contrats et invariants utiles. Ne pas supposer que l’outil charge automatiquement les instructions locales. Les transmettre aux rôles concernés par référence, sans recopier les documents.

Le contrat décrit l'attendu, le code l'existant et une preuve l'observation sur une base précise. Ne jamais substituer l'un aux autres. Une source historique, un résumé ou un rapport d'agent ne décide pas d'un nouveau comportement.

Pour une nouvelle capacité, une fondation technique ou une évolution architecturale significative, rechercher les références pertinentes dans la bibliothèque déclarée, si elle existe. Charger `project-resources` avant cette consultation. L'orchestrateur transmet les points d'entrée utiles aux rôles concernés ; chacun consulte ce dont son travail dépend, dans son périmètre autorisé. Ne pas imposer une consultation sans valeur pour le mandat.

## Simplicité et proportionnalité

Privilégier la solution la plus simple qui satisfait durablement le besoin établi, les contraintes du projet et les garanties requises (KISS).

Ne pas introduire de fonctionnalité, abstraction, dépendance, infrastructure, configuration ou mécanisme d'extension pour un besoin seulement hypothétique (YAGNI). Réutiliser l'existant lorsqu'il est adapté, sans généralisation prématurée.

Évaluer la complexité globale d'une solution, son coût de maintenance, ses dépendances et ses risques, et non uniquement sa facilité d'implémentation immédiate. La simplicité n'est pas une minimisation artificielle du nombre de lignes.

Lorsqu'une difficulté technique entraîne une extension significative du périmètre, réexaminer le besoin initial, les garanties réellement nécessaires et la valeur du travail supplémentaire. Envisager une solution plus simple, un report ou l'acceptation explicite d'un compromis avant de développer un mécanisme compensatoire. Soumettre au porteur les arbitrages matériels hors mandat.

Proportionner les investigations, tests, preuves et revues aux risques concrets, à la criticité et à la réversibilité des changements. Réutiliser les preuves valides et arrêter les travaux dont l'apport devient insuffisant, sans omettre les contrôles requis.

Pour une règle objectivement vérifiable, privilégier les contrôles déterministes existants plutôt que des vérifications manuelles répétées. Ajouter un contrôle seulement si son bénéfice durable justifie son coût ; vérifier qu’il détecte réellement la violation visée. Réserver le jugement des agents aux risques, exceptions et décisions qui en ont besoin.

Lorsqu’un arbitrage métier est nécessaire, formuler une question autonome : situation et source, cas concret non résolu, question unique avec options et recommandation motivée, puis conséquence et échéance de la décision. Employer les termes du métier et conserver la réponse dans la source propriétaire si elle doit durer.

Respecter les technologies, conventions et contraintes de l'environnement cible. Éviter les couplages inutiles sans rechercher une portabilité, une extensibilité ou une indépendance technique non demandée.

Ces principes ne permettent ni de réduire silencieusement les garanties approuvées, ni de contourner une permission, un contrat, une protection ou une décision humaine. Tout compromis matériel doit être explicite.

## Propriété du travail

| Rôle | Travail dans son périmètre autorisé | Limites permanentes |
| --- | --- | --- |
| Orchestrateurs | Cadrage, délégation, checkpoint privé unique, rapport | Aucun shell, test ou accès direct au code applicatif ; aucune édition du dépôt |
| `implementer` | Production, tests et documentation technique de la mission hors TDD | Aucune autorisation implicite sur politique, secrets, environnements persistants ou distants |
| `tdd-implementer` | Production et documentation technique | Jamais les tests, fixtures, helpers ou attendus, même pour diagnostiquer ou formater |
| `test-writer` | Tests et helpers de fonctionnalité explicitement autorisés | Ni production, politique, harnais partagé, base de données ni délégation |
| `test-contract-designer` | Contrat ou supplément privé versionné | Aucune implémentation, édition de tests, exécution de tests ou délégation |
| `reviewer` | Inspection et vérifications non mutantes permises | Aucune correction, délégation, préparation de base ni opération de livraison |
| `investigator` | Inspection et diagnostic argumenté | Aucune écriture, exécution de tests, opération de base ni délégation |

Les chemins et outils réellement utilisables sont définis par l'adaptation et les permissions effectives. Un rôle ne gagne aucun droit par ce tableau. Les contrats et checkpoints sont les seules exceptions d'écriture des rôles concernés, par outil natif et aux emplacements privés désignés. Les sources d'état, de décisions et de dette protégées restent au propriétaire désigné ; les agents en proposent un delta textuel.

## Réalisation et revue

Hors TDD, déléguer le lot à `implementer`, puis une revue `FULL` indépendante sur le candidat cohérent et ses preuves. En TDD, suivre [la politique de tests](tests.md) : writer indépendant, observation RED puis réalisation GREEN par l'implémenteur dans la même délégation lorsque le mandat le permet, revue du lot.

Réparer une erreur ordinaire dans le mandat sans nouvelle approbation. Investigator intervient seulement pour une difficulté substantielle encore non qualifiée. Une cause résolue par investigation n'est ni une implémentation terminée, ni GREEN, ni un verdict de revue. Un refus opérationnel, un contrat indispensable perdu ou une décision métier/sécurité nouvelle n'est pas un problème à contourner par investigation.

Après `CHANGES REQUESTED`, transmettre les findings ouverts au propriétaire de chaque correction. Une session indépendante de reviewer réalise `FOLLOW_UP` sur ces findings, les réparations et leurs effets directs. Ne pas répéter `FULL` ou toute une campagne inchangée à chaque passage. Préserver les preuves encore applicables avec leur auteur et leur base ; rejouer les contrôles réellement invalidés.

Un finding bloquant ouvert ou inconclusif interdit `PASS`. `CHANGES REQUESTED — REQUALIFICATION REQUIRED` arrête la réparation automatique concernée et transmet la décision précise au porteur. Ne pas l'annuler via Investigator. Un redesign matériel nécessite un mandat et une portée de revue adaptés.

## Budgets permanents

Ces valeurs sont les défauts de la méthode, pas des objectifs de consommation ni des permissions. Un mandat peut préciser une allocation explicite. Les compteurs appartiennent à la mission logique, indépendamment des sessions.

| Compteur | Plafond par défaut |
| --- | --- |
| Reproductions diagnostiques par obstacle | 6 |
| Consultations Investigator par obstacle | 3 |
| Reproductions diagnostiques par mission | 18 |
| Consultations Investigator par mission | 9 |
| Continuations consécutives sans progrès concret au même stade | 2 |
| Réparations suivies de `FOLLOW_UP`, hors TDD | 3 |
| Cycles réparation / `FOLLOW_UP`, TDD | 2 |

Compter chaque reproduction qui cherche une cause inconnue, même interrompue ou sans trace. Ne pas compter lectures, inspection Git, format/typecheck, essai hors base du transport de preuve, RED/GREEN prévu ni vérification d'une cause déjà établie. Réparer la collecte ne qualifie pas la cause applicative ; la reproduction suivante qui la recherche reste diagnostique. Une consultation de procédure fictive n'est pas une investigation réelle de l'obstacle.

Conserver le même obstacle lorsque l'échec se déplace dans les couches d'une même opération. Avant un appel coûteux, définir la question et l'observation attendue ; ensuite relever l'apprentissage. Arrêter les relances identiques sans valeur nouvelle avant même le plafond. À épuisement, suspendre les nouvelles tentatives non autorisées et rapporter `BUDGET_EXHAUSTED` si cela bloque ; une correction déjà qualifiée et ses vérifications restent possibles dans les droits existants.

Le porteur peut autoriser une extension diagnostique finie par obstacle ou mission. Une extension d'obstacle augmente aussi l'enveloppe mission du même montant, une fois. Enregistrer l'autorisation, les allocations et consommations ; une répétition de l'autorisation ne s'additionne pas et « reprends » n'ajoute rien. Lors d'un changement de politique, retenir la capacité la plus grande entre le nouveau défaut et l'allocation déjà accordée, puis soustraire la consommation établie ; ne pas additionner les deux capacités. Reconstruire un compte incertain depuis les preuves, sans inventer un reliquat.

Après le plafond de réparation TDD, une extension humaine explicite, finie et propre à la mission est possible. Avant reprise, consigner sa provenance, les cycles consommés, le nombre exact ajouté et le périmètre restant. Elle ne modifie ni budget diagnostique, ni arrêt pour absence de progrès, ni permissions, gels ou revue. Les agents ne prolongent aucun plafond de leur propre initiative.

Une continuation de revue interrompue ne consomme pas artificiellement un nouveau cycle de réparation. Une preuve utile ou un travail achevé constitue un progrès ; refaire l'inventaire ou renommer un checkpoint n'en constitue pas. Pour une première implémentation sans diff, autoriser au plus deux relais supplémentaires sans progrès fonctionnel, dans la même allowance de non-progrès, avec une prochaine capacité précise. Un arrêt réel prévaut ; ne pas fabriquer une modification cosmétique pour franchir cette limite.

## Artefacts et reprise

Maintenir un checkpoint courant court, aux emplacements privés définis par le projet. Il référence le mandat exact, la base, les changements utiles, gels, preuves, findings, consommations et prochaine action. L'actualiser aux transitions significatives ; remplacer les anciennes prochaines étapes, sans journal par tour ni duplication de logs. Un checkpoint n'est pas une preuve d'exécution.

Le designer marque un contrat `DRAFT` jusqu'à relecture de son contenu complet, puis `COMPLETE`. Préserver chaque version émise ; une évolution normative reçoit un supplément/version ciblé avec source et clauses remplacées. Une clarification technique ordinaire n'exige pas un nouveau contrat. Ne pas reconstruire des attentes perdues depuis un résumé.

Garder les originaux de preuve intacts, y compris les échecs après un succès. Identifier les analyses dérivées comme telles. Utiliser des fichiers directs sans liens symboliques pour les écritures privées autorisées. Lire le chemin exact d'un artefact référencé avant de le déclarer absent d'après un glob ou Git. La persistance locale n'est pas une sauvegarde : transférer explicitement les pièces indispensables lorsqu'une mission change de machine.

## Handoff et clôture

Transmettre le delta utile et la prochaine action avec : mandat/base, comportement et chemins changés, sources contractuelles exactes, preuves avec commande/auteur/base/portée/original, gels/findings, limites et décisions restantes. Rapporter séparément une observation directe, un résultat inspecté et une déclaration d'un autre rôle.

Une revue technique `PASS`, la recette humaine, un commit et un déploiement sont quatre états distincts. Reproduire seulement le plan de commit sûr fourni par le reviewer, sans inventer des commandes ni les exécuter. Ne pas qualifier une livraison partielle ou un diff vide comme une réalisation acceptée.

Proposer une dette uniquement pour un compromis concret acceptable, avec coût observé ou inféré, raison du report et signal de réexamen. Un défaut de sécurité, un contrat non satisfait ou un finding bloquant ne devient pas une dette pour obtenir `PASS`. Aucune dette justifiée est une conclusion normale ; aucun nouveau registre ou gate n'est nécessaire.
