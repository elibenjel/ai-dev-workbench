# Point d'entrée

**État : WB-03B.1 / 0.1.0, socle hors ligne livré.** Les deux objectifs restent distincts : préparer une méthode portable, puis qualifier son activation dans OpenCode.

1. Lire [README](README.md) et [AGENTS](AGENTS.md).
2. Pour l'outil : `src/cli.ts`, `src/snapshot.ts`, les modules de formats/fichiers/policy/runtime, puis `test/workbench.test.ts`.
3. Pour la méthode : [method/README](method/README.md), puis uniquement la procédure ou le rôle utile.
4. Pour Athanase : [adaptateur](adapters/athanase/README.md), [origine](adapters/athanase/provenance.json), et référence immuable.
5. Pour poursuivre : [ROADMAP](docs/ROADMAP.md) et [NATIVE-QUALIFICATION](docs/NATIVE-QUALIFICATION.md).

Le rapport [VALIDATION](docs/VALIDATION.md) décrit les exécutions réellement réalisées. Les smoke tests historiques Athanase ne qualifient pas rétroactivement les nouveaux gabarits ou le futur lanceur.

La prochaine étape est de déterminer le chargement effectif d'un profil externe sur une installation OpenCode identifiée, avec un projet synthétique et un serveur privé. Préserver le setup Athanase jusqu'à la qualification de l'adaptateur et à une migration réversible.
