# Implementation Library — adaptation personnelle

Racine : /home/elibenjel/dev/implementation-library
Lire AGENTS.md, README.md, docs/REUSE.md et la fiche concernée ; docs/RESOURCES.md pour les sources externes.
Bibliothèque consultative : extraire des mécanismes concrets, documenter provenance, adaptations, dépendances et limites. Pas de qualification autonome obligatoire, pas de registre d'état. Les garanties appartiennent au client destinataire.

Sources externes : /home/elibenjel/dev/implementation-library-resources/sources/<application>/ ; lire SOURCE.md avant de citer une provenance. Copies filtrées maintenues par le propriétaire, lecture seule, sans exécution ni accès aux dépôts actifs. Pas d'index central. Charger project-resources avant utilisation.

Workflow non-TDD privilégié. Orchestrateurs : documentation uniquement, délégation et checkpoint si utile dans .opencode/work/handoff-<mission-id>.md. Designer : .opencode/work/contract-<mission-id>-v<version>.md si nécessaire. Ces fichiers sont ignorés par Git. Mandats dans .opencode/missions/ en lecture seule. Le lanceur prépare les deux dossiers privés ; le propriétaire conserve les anciens artefacts et leurs références. Implémenteur : références, README racine et inventaire des candidats selon mandat. En TDD, production dans reference/, tests dans tests/ ; aucun test obligatoire par défaut. Les rôles d'analyse et de revue n'éditent rien.

Commandes autorisées d'inspection : git status --short, git diff, git diff --check, depuis la racine uniquement. Aucun npm, PostgreSQL, exécution de sources, MCP ou publication autorisés par ce profil. Les tests existants sont facultatifs ; demander une adaptation explicite si une mission exige leur exécution. Commits/push et modifications du setup réservés au propriétaire.

Candidat natif attendu : /home/elibenjel/.local/state/ai-dev-workbench/implementation-library/candidate. Ne pas déplacer sans recomposer et adapter les chemins. Les règles natives ne sont pas un confinement système ; respecter les refus et les frontières du mandat.
