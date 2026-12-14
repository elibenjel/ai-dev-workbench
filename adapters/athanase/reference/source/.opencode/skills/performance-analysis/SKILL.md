---
name: performance-analysis
description: Assess material growth risks in affected data paths, choose proportional evidence, and distinguish a necessary correction, acceptable simple solution or justified deferral.
---

# Performance analysis

Load when a lot creates or changes a data path whose work grows with collections (including shared refreshes, summaries, histories and exports), when latency is reported, or when a concrete cost risk is being designed, investigated or reviewed. The relevant orchestrator delegates source inspection and tests to authorized roles. Do not load for unrelated work. This procedure grants no new shell, database, edit or test authority. If unavailable, report the exact failure and pause only the dependent analysis; never bypass a denial.

## Coût des parcours de données

Lorsqu'un lot crée ou modifie une lecture de collection, une synthèse, un graphe, un historique, un export ou un rafraîchissement partagé, inclure dans l'inspection normale un examen bref du parcours affecté : déclencheur utilisateur ou job, appels, données chargées et population qui fait croître le travail. Partir de l'usage et des volumes connus ou d'une hypothèse explicite ; ne pas inventer un objectif de grande échelle.

Repérer les amplifications concrètes : lecture en boucle d'une même donnée commune, récupération de toutes les pages pour un sélecteur ou un compteur, calcul complet avant pagination, multiplication de populations dans une jointure, graphe reconstruit à chaque recherche ou invalidation relançant un travail large. La réutilisation d'une règle métier n'impose pas celle de sa projection la plus détaillée. Ces signaux appellent un jugement, pas une optimisation systématique.

- **Corriger dans le lot** un coût manifestement disproportionné ou une régression matérielle, établi par le mécanisme et son usage plausible ou par des mesures. Préférer une simplification locale démontrable, en conservant les frontières d'autorisation, de transaction et d'historique.
- **Conserver sans dette** une solution simple dont le coût reste acceptable pour l'usage justifié. Une boucle, un chargement complet d'une petite collection bornée ou un gain théorique ne constitue pas à lui seul un défaut. Ne pas introduire cache, index, abstraction ou instrumentation durable sans bénéfice concret.
- **Proposer un report** lorsqu'une amélioration utile reste moins prioritaire que son coût ou son risque et que le compromis est acceptable. Suivre la [procédure de dette](../../../docs/DOCUMENTATION.md#dettes-techniques-différées), sans transformer un finding bloquant en dette ni ouvrir un nouveau circuit d'approbation.

Mesurer lorsqu'une lenteur est rapportée, qu'une optimisation constitue l'objectif du lot ou qu'une incertitude concrète empêche cet arbitrage. Choisir la preuve la moins coûteuse selon la [stratégie de tests](../../../docs/architecture/TEST-STRATEGY.md#preuves-de-performance-ciblées). Sans risque matériel identifié, l'inspection peut suffire ; aucun benchmark ni test supplémentaire n'est exigé par défaut.

L'implémenteur qualifie le coût et ses limites ; le reviewer examine ce point dans la revue existante. Les orchestrateurs délèguent cette analyse aux rôles habilités et transmettent les preuves utiles. Conserver dans le relais normal les conclusions significatives, sans rapport parallèle. Un `pnpm check` vert ou une revue PASS ne qualifie pas à lui seul la latence ; ne pas confondre conformité fonctionnelle, risque structurel et performance mesurée. Les permissions et responsabilités restent inchangées.
