---
name: technical-diagnosis
description: Diagnostiquer une cause inconnue, préparer une observation temporaire, consulter Investigator ou examiner une instrumentation sans répétitions aveugles ni droits nouveaux.
---

# Diagnostic technique

Appliquer [les budgets](../../policies/workflow.md#budgets-permanents), [la classification des refus](../../policies/permissions.md#qualifier-un-refus) et [la politique de logs](../../policies/logging.md). Une correction déjà qualifiée ou une inspection ordinaire ne nécessite pas une cérémonie supplémentaire. Le skill n'accorde aucun outil ni changement de propriétaire.

## Établir l'observation utile

1. **Lire les originaux.** Relever les étapes réellement établies, le premier point inconnu et les preuves disponibles. Un `503`, un conflit générique ou une incompatibilité statique ne localise pas à lui seul un échec runtime.
2. **Formuler une question discriminante.** Nommer les hypothèses que la prochaine observation distinguera. Ne pas rejouer le même cas seulement pour espérer une erreur plus détaillée.
3. **Vérifier le transport.** Identifier le chemin de l'information depuis le processus ou l'appel jusqu'à l'artefact lisible : stdout/stderr, capture, branche d'échec, conservation. Employer le debug existant autorisé. Tester le transport hors base seulement s'il est nouveau ou incertain ; s'il fonctionne, le réutiliser.
4. **Choisir le minimum utile.** Étapes, codes stables disponibles, statut de terminaison, présence et taille de captures ou alias synthétiques peuvent suffire. Le debug autorisé conserve également les erreurs originales, causes, piles et diagnostics inconnus/multilignes selon la politique du projet. Protéger les secrets sans supprimer arbitrairement l'information utile.
5. **Exécuter par le propriétaire.** Une observation de production appartient à l'implémenteur habilité ; en TDD, tests et helpers permis restent au writer. Investigator inspecte, l'orchestrateur délègue. Un mandat de vérification seule ne gagne pas d'édition.

## Neutralité et intégrité

Préserver nombre d'appels, arguments, ordre, identité, état, transaction, erreur originale et rollback. Extraire une valeur déjà calculée dans une variable est acceptable si la même valeur atteint le même comparateur, sans mutation, normalisation ou appel métier supplémentaire. Un `catch` ne transforme pas l'erreur ni le résultat.

Ne pas modifier une précondition essentielle, faire passer une fixture en force, assouplir un attendu, ajouter un privilège spéculatif ou altérer le harnais pour observer. L'instrumentation autorisée s'exerce dans le contexte prévu au mandat, généralement TEST ; la convention debug ne donne aucun droit d'accès distant ou aux secrets.

Une défaillance de collecte peut être démontrée et corrigée séparément de la cause applicative. Sa réparation ne qualifie pas cette cause ; une reproduction suivante qui la cherche consomme toujours le budget diagnostique. Préserver les preuves d'échec même si elles sont partielles.

## Terminer ou escalader

Une fois la cause étayée, corriger dans le mandat et retirer les marqueurs temporaires. Vérifier le scénario affecté sans cette instrumentation. Un support générique ne reste que pour une utilité durable, sûre et revue avec le lot.

Pour une difficulté substantielle, transmettre à Investigator une question bornée avec originaux et budget restant. Ne pas demander une consultation après chaque trace. Si l'observation indispensable est bloquée, nommer l'action, la cible, le rôle et la règle ou erreur exacte ; appliquer la classification des refus sans contourner l'opération.

Le reviewer examine neutralité, confidentialité, propriété, conservation de l'erreur, retrait et preuve finale dans la revue existante. Ni le debug seul ni une cause `RESOLVED` ne vaut GREEN ou acceptation.
